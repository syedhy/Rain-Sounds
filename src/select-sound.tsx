import { Action, ActionPanel, Color, Grid, Icon, Keyboard, List, showToast, Toast } from "@raycast/api";
import { showFailureToast, useCachedState, usePromise } from "@raycast/utils";
import { useRef, useState } from "react";
import {
  accentLayersEnabled,
  getState,
  isCached,
  percent,
  play,
  PlayerState,
  refreshMenuBar,
  setVolume,
  stepVolume,
  stopSound,
  VOLUMES,
} from "./audio-logic";
import { getFavorites, toggleFavorite } from "./favorites";
import { getCategoryIcon, getSoundIcon, volumeBar } from "./sound-theme";
import { categories, Category, findCategoryForSound, findSound, FIRE_SOUND_ID, RAIN_SOUND_ID, Sound } from "./sounds";

const decreaseVolumeShortcut: Keyboard.Shortcut = {
  macOS: { modifiers: ["cmd"], key: "-" },
  Windows: { modifiers: ["ctrl"], key: "-" },
};

const increaseVolumeShortcut: Keyboard.Shortcut = {
  macOS: { modifiers: ["cmd"], key: "=" },
  Windows: { modifiers: ["ctrl"], key: "=" },
};

const setVolumeShortcut: Keyboard.Shortcut = {
  macOS: { modifiers: ["cmd", "shift"], key: "v" },
  Windows: { modifiers: ["ctrl", "shift"], key: "v" },
};

const favoriteShortcut: Keyboard.Shortcut = {
  macOS: { modifiers: ["cmd"], key: "f" },
  Windows: { modifiers: ["ctrl"], key: "f" },
};

function isBuiltIn(id: string): boolean {
  return id === RAIN_SOUND_ID || id === FIRE_SOUND_ID;
}

function ToggleLayoutAction({ layout, onToggleLayout }: { layout: "detail" | "grid"; onToggleLayout: () => void }) {
  return (
    <Action
      title={layout === "grid" ? "Switch to Detail View" : "Switch to Icon Grid"}
      icon={layout === "grid" ? Icon.Sidebar : Icon.AppWindowGrid3x3}
      onAction={onToggleLayout}
      shortcut={{
        macOS: { modifiers: ["cmd"], key: "l" },
        Windows: { modifiers: ["ctrl"], key: "l" },
      }}
    />
  );
}

function buildDetailMarkdown(
  sound: Sound,
  category: Category,
  state: PlayerState | undefined,
  cached: boolean,
  isFavorited: boolean,
  effectsOn: boolean,
): string {
  const volume = state?.volume ?? 0.75;
  const isPlaying = state?.playingId === sound.id && !!state.pid;
  const currentSound = state?.playingId ? findSound(state.playingId) : undefined;

  const lines: string[] = [];
  lines.push(`# ${sound.label}${isFavorited && !isBuiltIn(sound.id) ? "  ★" : ""}`);
  lines.push("");

  if (sound.kind === "local") {
    if (sound.id === RAIN_SOUND_ID) {
      lines.push(
        effectsOn
          ? "Layered rain soundscape with distant thunder and heavy rain swells."
          : "Steady rain loop with ambient effects turned off.",
      );
    } else if (sound.id === FIRE_SOUND_ID) {
      lines.push(
        effectsOn
          ? "Layered fireplace ambience with warm crackles and soft pops."
          : "Steady fireplace loop with ambient effects turned off.",
      );
    } else {
      lines.push("Built-in soundscape, ready offline.");
    }
    lines.push("");
  } else if (cached) {
    lines.push("Cached locally for instant, loudness-matched playback.");
    lines.push("");
  } else {
    lines.push("Downloads once on first play and automatically matches your loudness ceiling.");
    lines.push("");
  }

  lines.push("---");
  lines.push("");

  if (isPlaying) {
    lines.push(`### Now Playing`);
    lines.push(`\`${volumeBar(volume, 12)}\`  **${percent(volume)}**`);
  } else if (currentSound) {
    lines.push(`### ${category.title}`);
    lines.push(`Currently playing **${currentSound.label}** at \`${volumeBar(volume, 8)}\` **${percent(volume)}**.`);
    lines.push("");
    lines.push("Press `↵` to switch to this sound.");
  } else {
    lines.push(`### ${category.title}`);
    lines.push(`Volume: \`${volumeBar(volume, 12)}\`  **${percent(volume)}**`);
    lines.push("");
    lines.push("Press `↵` to start listening.");
  }

  return lines.join("\n");
}

export default function Command() {
  const { data: state, isLoading, revalidate } = usePromise(async () => getState());
  const [favorites, setFavorites] = useState<string[]>(() => getFavorites());
  const [busy, setBusy] = useState<string>();
  const pendingActions = useRef(0);
  const [filter, setFilter] = useState("all");
  const [layout, setLayout] = useCachedState<"detail" | "grid">("view-layout", "detail");
  const [searchText, setSearchText] = useState("");
  const [selectedItemId, setSelectedItemId] = useState<string>();
  const toggleLayout = () => setLayout((current) => (current === "grid" ? "detail" : "grid"));
  const effectsOn = accentLayersEnabled();

  async function run(id: string, title: string, fn: () => unknown, interrupt = false) {
    if (pendingActions.current && !interrupt) return;
    pendingActions.current++;
    setBusy(id);
    const toast = showToast({ style: Toast.Style.Animated, title }).catch(() => undefined);
    try {
      await fn();
      (await toast)?.hide();
    } catch (e) {
      (await toast)?.hide();
      await showFailureToast(e, { title: "Rain Sounds" });
    } finally {
      if (--pendingActions.current === 0) setBusy(undefined);
      revalidate();
    }
  }

  async function handleToggleFavorite(sound: Sound) {
    const result = toggleFavorite(sound.id);
    setFavorites(result.favorites);
    refreshMenuBar();
    await showToast({
      style: Toast.Style.Success,
      title: result.favorited ? `Pinned ${sound.label}` : `Unpinned ${sound.label}`,
    });
  }

  const volume = state?.volume ?? 0.75;
  const playingId = state?.pid ? state.playingId : undefined;
  const playingSound = playingId ? findSound(playingId) : undefined;
  const favoriteSet = new Set(favorites);

  const featuredCategory = categories.find((c) => c.id === "featured")!;
  const pinnedSounds = favorites.map((id) => findSound(id)).filter((s): s is Sound => !!s);
  const topSectionSounds: Sound[] = [...featuredCategory.sounds, ...pinnedSounds];
  const otherCategories = categories.filter((c) => c.id !== "featured");

  const navigationTitle = playingSound
    ? `Rain Sounds — ${playingSound.label} · ${percent(volume)}`
    : `Rain Sounds — Volume ${percent(volume)}`;

  const stopAction = (
    <Action
      title="Stop Sounds"
      icon={Icon.StopFilled}
      style={Action.Style.Destructive}
      shortcut={Keyboard.Shortcut.Common.RemoveAll}
      onAction={() => run("*", "Stopping sound", stopSound, true)}
    />
  );

  const volumeSection = (
    <ActionPanel.Section title={`Volume (${percent(volume)})`}>
      <Action
        title="Decrease Volume (-5%)"
        icon={Icon.SpeakerDown}
        shortcut={decreaseVolumeShortcut}
        onAction={() => {
          const next = stepVolume(volume, -1);
          if (next !== volume) {
            run("*", `Volume ${percent(next)}`, () => setVolume(next), true);
          }
        }}
      />
      <Action
        title="Increase Volume (+5%)"
        icon={Icon.SpeakerUp}
        shortcut={increaseVolumeShortcut}
        onAction={() => {
          const next = stepVolume(volume, 1);
          if (next !== volume) {
            run("*", `Volume ${percent(next)}`, () => setVolume(next), true);
          }
        }}
      />
      <ActionPanel.Submenu title="Set Volume" icon={Icon.SpeakerOn} shortcut={setVolumeShortcut}>
        {VOLUMES.map((v) => (
          <Action
            key={v}
            title={percent(v)}
            icon={v === volume ? Icon.Checkmark : undefined}
            onAction={() => run("*", `Volume ${percent(v)}`, () => setVolume(v), true)}
          />
        ))}
      </ActionPanel.Submenu>
    </ActionPanel.Section>
  );

  function renderSoundItem(sound: Sound, category: Category) {
    const isPlaying = playingId === sound.id;
    const isFav = favoriteSet.has(sound.id);
    const icon = getSoundIcon(sound.id);
    const cached = isCached(sound);

    const actions = (
      <ActionPanel>
        {isPlaying ? (
          <Action
            title="Stop"
            icon={Icon.Stop}
            onAction={() => run(sound.id, `Stopping ${sound.label}`, stopSound, true)}
          />
        ) : (
          <Action
            title="Play"
            icon={Icon.Play}
            onAction={() => run(sound.id, `Playing ${sound.label}`, () => play(sound.id), true)}
          />
        )}
        {!isBuiltIn(sound.id) && (
          <Action
            title={isFav ? "Unpin from Top" : "Pin to Favorites"}
            icon={isFav ? Icon.StarDisabled : Icon.Star}
            shortcut={favoriteShortcut}
            onAction={() => handleToggleFavorite(sound)}
          />
        )}
        {volumeSection}
        {(playingSound || busy) && stopAction}
        <ActionPanel.Section title="View">
          <ToggleLayoutAction layout={layout} onToggleLayout={toggleLayout} />
        </ActionPanel.Section>
      </ActionPanel>
    );

    const keywords = [
      sound.id,
      category.title,
      ...(isFav ? ["favorite", "pinned", "star"] : []),
      ...(sound.kind === "local" ? ["builtin", "built-in", "offline", "layered"] : []),
    ];

    if (layout === "grid") {
      return (
        <Grid.Item
          key={sound.id}
          id={sound.id}
          title={sound.label}
          subtitle={isPlaying ? percent(volume) : sound.kind === "local" ? "Built-in" : undefined}
          content={isPlaying ? { source: icon.source, tintColor: Color.Green } : icon}
          accessory={
            isPlaying
              ? { icon: { source: Icon.SpeakerOn, tintColor: Color.Green }, tooltip: "Playing" }
              : isFav
                ? { icon: { source: Icon.Star, tintColor: Color.Yellow }, tooltip: "Pinned favorite" }
                : sound.kind === "remote" && !cached
                  ? { icon: Icon.Download, tooltip: "Downloads on first play" }
                  : undefined
          }
          keywords={keywords}
          actions={actions}
        />
      );
    }

    return (
      <List.Item
        key={sound.id}
        id={sound.id}
        icon={isPlaying ? { source: icon.source, tintColor: Color.Green } : icon}
        title={sound.label}
        keywords={keywords}
        accessories={[
          ...(isFav ? [{ icon: { source: Icon.Star, tintColor: Color.Yellow }, tooltip: "Pinned favorite" }] : []),
          ...(sound.kind === "remote" && !cached ? [{ icon: Icon.Download, tooltip: "Downloads on first play" }] : []),
          ...(isPlaying ? [{ tag: { value: percent(volume), color: Color.Green } }] : []),
        ]}
        detail={
          <List.Item.Detail
            markdown={buildDetailMarkdown(sound, category, state, cached, isFav, effectsOn)}
            metadata={
              <List.Item.Detail.Metadata>
                <List.Item.Detail.Metadata.Label
                  title="Category"
                  text={category.title}
                  icon={getCategoryIcon(category.id)}
                />
                <List.Item.Detail.Metadata.TagList title="Status">
                  {isPlaying ? (
                    <List.Item.Detail.Metadata.TagList.Item text="Playing" color={Color.Green} />
                  ) : (
                    <List.Item.Detail.Metadata.TagList.Item text="Ready" color={Color.SecondaryText} />
                  )}
                  {sound.kind === "local" ? (
                    <List.Item.Detail.Metadata.TagList.Item text="Built-in" color={Color.Blue} />
                  ) : cached ? (
                    <List.Item.Detail.Metadata.TagList.Item text="Cached" color={Color.Purple} />
                  ) : (
                    <List.Item.Detail.Metadata.TagList.Item text="Downloads Once" color={Color.SecondaryText} />
                  )}
                  {isFav && <List.Item.Detail.Metadata.TagList.Item text="Favorite" color={Color.Yellow} />}
                </List.Item.Detail.Metadata.TagList>
                <List.Item.Detail.Metadata.Label title="Volume" text={percent(volume)} />
                {sound.kind === "local" && (
                  <List.Item.Detail.Metadata.Label
                    title="Effects"
                    text={effectsOn ? "Thunder / Crackles On" : "Steady Base Only"}
                  />
                )}
                <List.Item.Detail.Metadata.Separator />
                <List.Item.Detail.Metadata.Label title="Play / Stop" text="↵" />
                {!isBuiltIn(sound.id) && (
                  <List.Item.Detail.Metadata.Label title={isFav ? "Unpin Favorite" : "Pin Favorite"} text="⌘F" />
                )}
                <List.Item.Detail.Metadata.Label title="Volume ±5%" text="⌘= / ⌘-" />
                <List.Item.Detail.Metadata.Label title="Quick Levels" text="⌘⇧V" />
                <List.Item.Detail.Metadata.Label title="Switch View" text="⌘L" />
                <List.Item.Detail.Metadata.Label title="Stop Sound" text="⌃⇧X" />
              </List.Item.Detail.Metadata>
            }
          />
        }
        actions={actions}
      />
    );
  }

  const layoutActions = (
    <ActionPanel>
      {(playingSound || busy) && stopAction}
      <ToggleLayoutAction layout={layout} onToggleLayout={toggleLayout} />
    </ActionPanel>
  );

  const sections: { key: string; title: string; items: { sound: Sound; category: Category }[] }[] = [];
  if (filter === "all") {
    sections.push({
      key: "featured-and-favorites",
      title: pinnedSounds.length > 0 ? "Featured & Favorites" : "Featured",
      items: topSectionSounds.map((s) => ({
        sound: s,
        category: findCategoryForSound(s.id) ?? featuredCategory,
      })),
    });
    for (const c of otherCategories) {
      const list = c.sounds.filter((s) => !favoriteSet.has(s.id));
      if (!list.length) continue;
      sections.push({
        key: c.id,
        title: c.title,
        items: list.map((s) => ({ sound: s, category: c })),
      });
    }
  } else if (filter === "favorites") {
    sections.push({
      key: "favorites",
      title: "Favorites & Built-in",
      items: topSectionSounds.map((s) => ({
        sound: s,
        category: findCategoryForSound(s.id) ?? featuredCategory,
      })),
    });
  } else {
    const cat = categories.find((c) => c.id === filter);
    if (cat) {
      sections.push({
        key: cat.id,
        title: cat.title,
        items: cat.sounds.map((s) => ({ sound: s, category: cat })),
      });
    }
  }

  if (layout === "grid") {
    return (
      <Grid
        columns={5}
        inset={Grid.Inset.Large}
        isLoading={isLoading || !!busy}
        navigationTitle={navigationTitle}
        searchBarPlaceholder="Search sounds…"
        searchText={searchText}
        onSearchTextChange={setSearchText}
        filtering
        selectedItemId={selectedItemId}
        onSelectionChange={(id) => setSelectedItemId(id ?? undefined)}
        actions={layoutActions}
        searchBarAccessory={
          <Grid.Dropdown tooltip="Filter Category" value={filter} onChange={setFilter}>
            <Grid.Dropdown.Item title="All Sounds" value="all" icon={Icon.Music} />
            <Grid.Dropdown.Item title="Favorites" value="favorites" icon={Icon.Star} />
            <Grid.Dropdown.Section title="Categories">
              {otherCategories.map((c) => (
                <Grid.Dropdown.Item key={c.id} title={c.title} value={c.id} icon={getCategoryIcon(c.id)} />
              ))}
            </Grid.Dropdown.Section>
          </Grid.Dropdown>
        }
      >
        {sections.map((section) => (
          <Grid.Section key={section.key} title={section.title}>
            {section.items.map(({ sound, category }) => renderSoundItem(sound, category))}
          </Grid.Section>
        ))}
      </Grid>
    );
  }

  return (
    <List
      isShowingDetail
      isLoading={isLoading || !!busy}
      navigationTitle={navigationTitle}
      searchBarPlaceholder="Search sounds…"
      searchText={searchText}
      onSearchTextChange={setSearchText}
      filtering
      selectedItemId={selectedItemId}
      onSelectionChange={(id) => setSelectedItemId(id ?? undefined)}
      actions={layoutActions}
      searchBarAccessory={
        <List.Dropdown tooltip="Filter Category" value={filter} onChange={setFilter}>
          <List.Dropdown.Item title="All Sounds" value="all" icon={Icon.Music} />
          <List.Dropdown.Item title="Favorites" value="favorites" icon={Icon.Star} />
          <List.Dropdown.Section title="Categories">
            {otherCategories.map((c) => (
              <List.Dropdown.Item key={c.id} title={c.title} value={c.id} icon={getCategoryIcon(c.id)} />
            ))}
          </List.Dropdown.Section>
        </List.Dropdown>
      }
    >
      {sections.map((section) => (
        <List.Section key={section.key} title={section.title}>
          {section.items.map(({ sound, category }) => renderSoundItem(sound, category))}
        </List.Section>
      ))}
    </List>
  );
}
