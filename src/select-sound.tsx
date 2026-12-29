import { Action, ActionPanel, Color, Grid, Icon, Keyboard, List, showToast, Toast } from "@raycast/api";
import { showFailureToast, useCachedState, usePromise } from "@raycast/utils";
import { useRef, useState } from "react";
import {
  accentLayersEnabled,
  defaultVolume,
  getMix,
  isCached,
  loadMix,
  Mix,
  percent,
  play,
  playingCount,
  refreshMenuBar,
  setMaster,
  setVolume,
  stepVolume,
  stop,
  stopAll,
  VOLUMES,
} from "./audio-logic";
import { getFavorites, toggleFavorite } from "./favorites";
import { emojiCardDataUri, getCategoryEmoji, getSoundEmoji, volumeBar } from "./sound-emojis";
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

const masterVolumeShortcut: Keyboard.Shortcut = {
  macOS: { modifiers: ["cmd"], key: "m" },
  Windows: { modifiers: ["ctrl"], key: "m" },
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
      title={layout === "grid" ? "Switch to Detail View" : "Switch to Card Grid"}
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
  mix: Mix | undefined,
  cached: boolean,
  isFavorited: boolean,
  effectsOn: boolean,
): string {
  const emoji = getSoundEmoji(sound.id);
  const entry = mix?.sounds[sound.id];
  const isPlaying = !!entry?.pid;
  const master = mix?.master ?? 1;
  const activeEntries = mix ? Object.entries(mix.sounds).filter(([, item]) => !!item.pid) : [];

  const lines: string[] = [];
  lines.push(`# ${emoji}  ${sound.label}${isFavorited && !isBuiltIn(sound.id) ? "  ⭐" : ""}`);
  lines.push("");

  if (sound.kind === "local") {
    if (sound.id === RAIN_SOUND_ID) {
      lines.push(
        effectsOn ? "*Layered rain with distant thunder and heavy rain swells.*" : "*Steady rain loop (layered effects off).*",
      );
    } else if (sound.id === FIRE_SOUND_ID) {
      lines.push(
        effectsOn ? "*Layered fireplace with warm crackles and soft pops.*" : "*Steady fireplace loop (layered effects off).*",
      );
    } else {
      lines.push("*Built-in soundscape, ready offline.*");
    }
    lines.push("");
  } else if (cached) {
    lines.push("*Downloaded and cached locally for instant playback.*");
    lines.push("");
  } else {
    lines.push("*Downloads once on first play and is loudness-matched automatically.*");
    lines.push("");
  }

  if (isPlaying && entry) {
    lines.push("### 🟢 Playing");
    lines.push(`\`${volumeBar(entry.volume)}\` **${percent(entry.volume)}**`);
    lines.push("");
  } else {
    lines.push(`### ${category.title}`);
    lines.push("Press `↵` to layer with your mix, or `⌘O` to play solo.");
    lines.push("");
  }

  if (activeEntries.length > 0) {
    lines.push("---");
    lines.push(`**Playing Now** · Master \`${volumeBar(master, 8)}\` ${percent(master)}`);
    lines.push("");
    for (const [id, item] of activeEntries) {
      const s = findSound(id);
      lines.push(`- 🟢 ${getSoundEmoji(id)} **${s?.label ?? id}** — ${percent(item.volume)}`);
    }
  }

  return lines.join("\n");
}

export default function Command() {
  const { data: mix, isLoading, revalidate } = usePromise(async () => getMix());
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

  const sounds = mix?.sounds ?? {};
  const master = mix?.master ?? 1;
  const playing = mix ? playingCount(mix) : 0;
  const favoriteSet = new Set(favorites);

  const featuredCategory = categories.find((c) => c.id === "featured")!;
  const pinnedSounds = favorites.map((id) => findSound(id)).filter((s): s is Sound => !!s);
  const topSectionSounds: Sound[] = [...featuredCategory.sounds, ...pinnedSounds];
  const otherCategories = categories.filter((c) => c.id !== "featured");

  let navigationTitle = "Rain Sounds";
  if (playing) navigationTitle += ` · ${playing} Playing`;
  if (playing && master < 1) navigationTitle += ` · Master ${percent(master)}`;

  const stopAllAction = (
    <Action
      title="Stop Sounds"
      icon={Icon.StopFilled}
      style={Action.Style.Destructive}
      shortcut={Keyboard.Shortcut.Common.RemoveAll}
      onAction={() => run("*", "Stopping sounds", stopAll, true)}
    />
  );

  const mixActions = playing > 0 && (
    <ActionPanel.Section title="Current Mix">
      <ActionPanel.Submenu
        title={`Master Volume (${percent(master)})`}
        icon={Icon.SpeakerHigh}
        shortcut={masterVolumeShortcut}
      >
        {VOLUMES.map((v) => (
          <Action
            key={v}
            title={percent(v)}
            icon={v === master ? Icon.Checkmark : undefined}
            onAction={() => run("*", `Master ${percent(v)}`, () => setMaster(v))}
          />
        ))}
      </ActionPanel.Submenu>
      {stopAllAction}
    </ActionPanel.Section>
  );

  function renderSoundItem(sound: Sound, category: Category) {
    const entry = sounds[sound.id];
    const isPlaying = !!entry?.pid;
    const isFav = favoriteSet.has(sound.id);
    const emoji = getSoundEmoji(sound.id);
    const cached = isCached(sound);

    const actions = (
      <ActionPanel>
        {isPlaying ? (
          <Action
            title="Stop"
            icon={Icon.Stop}
            onAction={() => run(sound.id, `Stopping ${sound.label}`, () => stop(sound.id), true)}
          />
        ) : (
          <Action
            title="Play"
            icon={Icon.Play}
            onAction={() => run(sound.id, `Starting ${sound.label}`, () => play(sound.id))}
          />
        )}
        <Action
          title="Play Solo"
          icon={Icon.Music}
          shortcut={Keyboard.Shortcut.Common.Open}
          onAction={() =>
            run(sound.id, `Playing ${sound.label}`, () =>
              loadMix([{ soundId: sound.id, volume: entry?.volume ?? defaultVolume() }]),
            )
          }
        />
        {!isBuiltIn(sound.id) && (
          <Action
            title={isFav ? "Unpin from Top" : "Pin to Favorites"}
            icon={isFav ? Icon.StarDisabled : Icon.Star}
            shortcut={favoriteShortcut}
            onAction={() => handleToggleFavorite(sound)}
          />
        )}
        {isPlaying && entry && (
          <ActionPanel.Section title="Volume">
            <Action
              title="Decrease Volume (-5%)"
              icon={Icon.SpeakerDown}
              shortcut={decreaseVolumeShortcut}
              onAction={() => {
                const next = stepVolume(entry.volume, -1);
                if (next !== entry.volume) {
                  run(sound.id, `${sound.label} ${percent(next)}`, () => setVolume(sound.id, next));
                }
              }}
            />
            <Action
              title="Increase Volume (+5%)"
              icon={Icon.SpeakerUp}
              shortcut={increaseVolumeShortcut}
              onAction={() => {
                const next = stepVolume(entry.volume, 1);
                if (next !== entry.volume) {
                  run(sound.id, `${sound.label} ${percent(next)}`, () => setVolume(sound.id, next));
                }
              }}
            />
            <ActionPanel.Submenu title="Set Volume" icon={Icon.SpeakerOn} shortcut={setVolumeShortcut}>
              {VOLUMES.map((v) => (
                <Action
                  key={v}
                  title={percent(v)}
                  icon={v === entry.volume ? Icon.Checkmark : undefined}
                  onAction={() => run(sound.id, `${sound.label} ${percent(v)}`, () => setVolume(sound.id, v))}
                />
              ))}
            </ActionPanel.Submenu>
          </ActionPanel.Section>
        )}
        {mixActions}
        {!playing && busy && stopAllAction}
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
          title={`${sound.label}${isFav ? " ⭐" : ""}`}
          subtitle={isPlaying && entry ? `● ${percent(entry.volume)}` : sound.kind === "local" ? "Built-in" : undefined}
          content={emojiCardDataUri(sound.id, category.id, isPlaying)}
          accessory={
            sound.kind === "remote" && !cached
              ? { icon: Icon.Download, tooltip: "Downloads on first play" }
              : isPlaying
                ? { icon: { source: Icon.SpeakerOn, tintColor: Color.Green }, tooltip: "Playing" }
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
        icon={emoji}
        title={sound.label}
        keywords={keywords}
        accessories={[
          ...(isFav ? [{ icon: { source: Icon.Star, tintColor: Color.Yellow }, tooltip: "Pinned favorite" }] : []),
          ...(sound.kind === "remote" && !cached ? [{ icon: Icon.Download, tooltip: "Downloads on first play" }] : []),
          ...(isPlaying && entry
            ? [
                {
                  tag: {
                    value: `● ${percent(entry.volume)}`,
                    color: Color.Green,
                  },
                },
              ]
            : []),
        ]}
        detail={
          <List.Item.Detail
            markdown={buildDetailMarkdown(sound, category, mix, cached, isFav, effectsOn)}
            metadata={
              <List.Item.Detail.Metadata>
                <List.Item.Detail.Metadata.Label
                  title="Category"
                  text={`${getCategoryEmoji(category.id)} ${category.title}`}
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
                    <List.Item.Detail.Metadata.TagList.Item text="Online" color={Color.SecondaryText} />
                  )}
                  {isFav && <List.Item.Detail.Metadata.TagList.Item text="Favorite" color={Color.Yellow} />}
                </List.Item.Detail.Metadata.TagList>
                {isPlaying && entry && (
                  <List.Item.Detail.Metadata.Label title="Volume" text={percent(entry.volume)} />
                )}
                {sound.kind === "local" && (
                  <List.Item.Detail.Metadata.Label
                    title="Effects"
                    text={effectsOn ? "Thunder / Crackles On" : "Steady Base Only"}
                  />
                )}
                <List.Item.Detail.Metadata.Separator />
                <List.Item.Detail.Metadata.Label title="Shortcuts" text="↵ Play · ⌘O Solo · ⌘F Pin" />
                <List.Item.Detail.Metadata.Label title="Controls" text="⌘- / ⌘= Vol · ⌘L Grid · ⌃⇧X Stop" />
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
      {busy && stopAllAction}
      <ToggleLayoutAction layout={layout} onToggleLayout={toggleLayout} />
    </ActionPanel>
  );

  // Build sections cleanly without duplicate item IDs.
  const sections: { key: string; title: string; items: { sound: Sound; category: Category }[] }[] = [];
  if (filter === "all") {
    sections.push({
      key: "featured-and-favorites",
      title: pinnedSounds.length > 0 ? "⭐ Featured & Favorites" : "✨ Featured (Built-in)",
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
        title: `${getCategoryEmoji(c.id)} ${c.title}`,
        items: list.map((s) => ({ sound: s, category: c })),
      });
    }
  } else if (filter === "favorites") {
    const list = topSectionSounds;
    sections.push({
      key: "favorites",
      title: "⭐ Favorites & Built-in",
      items: list.map((s) => ({
        sound: s,
        category: findCategoryForSound(s.id) ?? featuredCategory,
      })),
    });
  } else if (filter === "in-mix") {
    const activeList = Object.entries(sounds)
      .filter(([, entry]) => !!entry.pid)
      .map(([id]) => findSound(id))
      .filter((s): s is Sound => !!s);
    if (activeList.length > 0) {
      sections.push({
        key: "playing-now",
        title: "🟢 Playing Now",
        items: activeList.map((s) => ({
          sound: s,
          category: findCategoryForSound(s.id) ?? featuredCategory,
        })),
      });
    }
  } else {
    const cat = categories.find((c) => c.id === filter);
    if (cat) {
      sections.push({
        key: cat.id,
        title: `${getCategoryEmoji(cat.id)} ${cat.title}`,
        items: cat.sounds.map((s) => ({ sound: s, category: cat })),
      });
    }
  }

  if (layout === "grid") {
    return (
      <Grid
        columns={4}
        aspectRatio="1"
        inset={Grid.Inset.Small}
        isLoading={isLoading || !!busy}
        navigationTitle={navigationTitle}
        searchBarPlaceholder="Find a sound to play…"
        searchText={searchText}
        onSearchTextChange={setSearchText}
        filtering
        selectedItemId={selectedItemId}
        onSelectionChange={(id) => setSelectedItemId(id ?? undefined)}
        actions={layoutActions}
        searchBarAccessory={
          <Grid.Dropdown tooltip="Filter Category" value={filter} onChange={setFilter}>
            <Grid.Dropdown.Item title="🎧  All Sounds" value="all" />
            <Grid.Dropdown.Item title="⭐  Favorites" value="favorites" />
            <Grid.Dropdown.Item title="🟢  Playing Now" value="in-mix" />
            <Grid.Dropdown.Section title="Categories">
              {categories.map((c) => (
                <Grid.Dropdown.Item key={c.id} title={`${getCategoryEmoji(c.id)}  ${c.title}`} value={c.id} />
              ))}
            </Grid.Dropdown.Section>
          </Grid.Dropdown>
        }
      >
        {filter === "in-mix" && playing === 0 && (
          <Grid.EmptyView
            icon="🔇"
            title="Nothing playing yet"
            description="Choose a sound from All Sounds to start listening."
            actions={layoutActions}
          />
        )}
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
      searchBarPlaceholder="Find a sound to play…"
      searchText={searchText}
      onSearchTextChange={setSearchText}
      filtering
      selectedItemId={selectedItemId}
      onSelectionChange={(id) => setSelectedItemId(id ?? undefined)}
      actions={layoutActions}
      searchBarAccessory={
        <List.Dropdown tooltip="Filter Category" value={filter} onChange={setFilter}>
          <List.Dropdown.Item title="🎧  All Sounds" value="all" />
          <List.Dropdown.Item title="⭐  Favorites" value="favorites" />
          <List.Dropdown.Item title="🟢  Playing Now" value="in-mix" />
          <List.Dropdown.Section title="Categories">
            {categories.map((c) => (
              <List.Dropdown.Item key={c.id} title={`${getCategoryEmoji(c.id)}  ${c.title}`} value={c.id} />
            ))}
          </List.Dropdown.Section>
        </List.Dropdown>
      }
    >
      {filter === "in-mix" && playing === 0 && (
        <List.EmptyView
          icon="🔇"
          title="Nothing playing yet"
          description="Choose a sound from All Sounds to start listening."
          actions={layoutActions}
        />
      )}
      {sections.map((section) => (
        <List.Section key={section.key} title={section.title}>
          {section.items.map(({ sound, category }) => renderSoundItem(sound, category))}
        </List.Section>
      ))}
    </List>
  );
}
