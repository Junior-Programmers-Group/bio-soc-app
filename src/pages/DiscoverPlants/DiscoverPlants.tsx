import { useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import SiteHeader from "../../components/Flora/SiteHeader";
import TabBar from "../../components/Flora/TabBar";
import SearchBar from "../../components/DiscoverPlant/SearchBar/SearchBar";
import { FilterSheet, FilterSidebar } from "../../components/DiscoverPlant/Filters/Filters";
import {
  EmptyState,
  PlantCards,
  PlantCardsMobile,
  PlantRows,
} from "../../components/DiscoverPlant/PlantGrid/PlantGrid";
import type { Plant } from "../../types/plant";
import { fetchPlants } from "../../services/plantService";
import { errorMessage } from "../../services/errors";
import { STATUS_OPTIONS } from "../../lib/status";
import { useIsMobile } from "../../hooks/useMediaQuery";
import {
  buildHabitRows,
  buildOriginRows,
  buildNationalRows,
  buildRankFilters,
  buildStatusRows,
  chooseRank,
  matchesQuery,
  visiblePlants,
  type HabitFilter,
  type NationalFilter,
  type OriginFilter,
  type RankKey,
  type SearchMode,
  type StatusFilter,
  type Taxonomy,
} from "./discoverLogic";
import styles from "./DiscoverPlants.module.css";
import Wordmark from "../../components/Flora/Wordmark";

export default function DiscoverPlants() {
  const isMobile = useIsMobile();
  const [searchParams] = useSearchParams();

  const [plants, setPlants] = useState<Plant[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [attempt, setAttempt] = useState(0); // bumped by "Try again"

  const [query, setQuery] = useState(searchParams.get("search") ?? "");
  const [mode, setMode] = useState<SearchMode>("all");
  const [taxonomy, setTaxonomy] = useState<Taxonomy>({});
  const [status, setStatus] = useState<StatusFilter>("All");
  const [habit, setHabit] = useState<HabitFilter>([]);
  const [origin, setOrigin] = useState<OriginFilter>("All");
  const [national, setNational] = useState<NationalFilter>("All");
  const [moreOpen, setMoreOpen] = useState(false);
  const [sort, setSort] = useState<"az" | "za">("az");
  const [view, setView] = useState<"grid" | "list">("grid");
  const [filtersOpen, setFiltersOpen] = useState(false); // desktop sidebar, hidden by default
  const [sheetOpen, setSheetOpen] = useState(false); // phone bottom sheet

  useEffect(() => {
    let isMounted = true;

    const load = async () => {
      setLoading(true);
      setLoadError("");
      try {
        const data = await fetchPlants();
        if (isMounted) setPlants(data);
      } catch (error) {
        if (isMounted) {
          setPlants([]);
          setLoadError(errorMessage(error, "We couldn't load the plants."));
        }
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    load();
    return () => {
      isMounted = false;
    };
  }, [attempt]);

  const searched = useMemo(() => plants.filter((p) => matchesQuery(p, query, mode)), [plants, query, mode]);
  const rankFilters = useMemo(() => buildRankFilters(searched, taxonomy), [searched, taxonomy]);
  const statusRows = useMemo(() => buildStatusRows(searched, taxonomy), [searched, taxonomy]);
  const habitRows = useMemo(() => buildHabitRows(searched, taxonomy), [searched, taxonomy]);
  const originRows = useMemo(() => buildOriginRows(searched, taxonomy), [searched, taxonomy]);
  const nationalRows = useMemo(() => buildNationalRows(searched, taxonomy), [searched, taxonomy]);
  const items = useMemo(
    () => visiblePlants(plants, query, mode, taxonomy, status, sort, habit, national, origin),
    [plants, query, mode, taxonomy, status, sort, habit, national, origin]
  );

  const onRank = (key: RankKey, value: string) => {
    setTaxonomy((current) => chooseRank(current, plants, key, value));
  };

  const chips = [
    ...rankFilters
      .filter((f) => f.value)
      .map((f) => ({ rank: f.label, value: f.value, remove: () => onRank(f.key, "") })),
    ...(status !== "All"
      ? [
          {
            rank: "Global status",
            value: STATUS_OPTIONS.find((s) => s.key === status)?.label ?? status,
            remove: () => setStatus("All"),
          },
        ]
      : []),
    ...(national !== "All"
      ? [
          {
            rank: "National status",
            value: nationalRows.find((r) => r.key === national)?.label ?? national,
            remove: () => setNational("All"),
          },
        ]
      : []),
    ...(origin !== "All"
      ? [
          {
            rank: "Origin",
            value: originRows.find((r) => r.key === origin)?.label ?? origin,
            remove: () => setOrigin("All"),
          },
        ]
      : []),
    ...habit.map((h) => ({ rank: "Growth habit", value: h, remove: () => setHabit((chosen) => chosen.filter((c) => c !== h)) })),
  ];
  const hasFilter = chips.length > 0;
  const countWord = items.length === 1 ? "plant" : "plants";

  const clearFilters = () => {
    setTaxonomy({});
    setStatus("All");
    setHabit([]);
    setOrigin("All");
    setNational("All");
  };
  const clearAll = () => {
    setQuery("");
    setTaxonomy({});
    setStatus("All");
    setHabit([]);
    setOrigin("All");
    setNational("All");
    setMode("all");
  };
  const toggleSort = () => setSort((s) => (s === "az" ? "za" : "az"));
  const sortLabel = sort === "az" ? "A–Z" : "Z–A";

  const filterProps = {
    rankFilters,
    statusRows,
    status,
    onStatus: setStatus,
    nationalRows,
    national,
    onNational: setNational,
    originRows,
    origin,
    onOrigin: setOrigin,
    habitRows,
    habit,
    onHabit: setHabit,
    onRank,
    onClear: clearFilters,
    hasFilter,
    moreOpen,
    onToggleMore: () => setMoreOpen((open) => !open),
  };

  const results = loadError ? (
    <EmptyState
      title="We couldn't load the plants"
      message={loadError}
      action="Try again"
      onAction={() => setAttempt((n) => n + 1)}
    />
  ) : loading ? (
    <p className={styles.loading}>Loading plants…</p>
  ) : items.length === 0 ? (
    <EmptyState
      title="No plants found"
      message="Check the spelling, or clear your filters."
      action="Clear all"
      onAction={clearAll}
    />
  ) : isMobile ? (
    <PlantCardsMobile plants={items} />
  ) : view === "grid" ? (
    <PlantCards plants={items} columns={filtersOpen ? 3 : 4} />
  ) : (
    <PlantRows plants={items} />
  );

  /* ---------------- phone ---------------- */
  if (isMobile) {
    return (
      <div className={`flora ${styles.mobilePage}`}>
        <div className={styles.mobileTop}>
          <Link to="/" className={styles.mobileBrand}>
            <img src="/logo-flora-dark.png" alt="" />
            <Wordmark size="sm" />
          </Link>
          <h1 className={styles.mobileTitle}>Discover plants</h1>
          <div className={styles.mobileSearchRow}>
            <div className={styles.mobileSearch}>
              <i className="bi bi-search"></i>
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search plants"
                aria-label="Search plants"
              />
            </div>
            <button
              type="button"
              className={styles.mobileFilterBtn}
              onClick={() => setSheetOpen(true)}
              title="Filters"
              aria-label="Filters"
            >
              <i className="bi bi-sliders2"></i>
              {hasFilter && <span className={styles.filterDot}></span>}
            </button>
          </div>
        </div>

        <div className={styles.mobileCountRow}>
          <span>
            <b>{loading ? "…" : items.length}</b> {countWord}
          </span>
          <button type="button" className={styles.mobileSort} onClick={toggleSort}>
            <i className="bi bi-arrow-down-up"></i>
            {sortLabel}
          </button>
        </div>

        <div className={styles.mobileResults}>{results}</div>

        <TabBar active="discover" />

        {sheetOpen && (
          <FilterSheet
            {...filterProps}
            count={items.length}
            countWord={countWord}
            onClose={() => setSheetOpen(false)}
          />
        )}
      </div>
    );
  }

  /* ---------------- desktop ---------------- */
  return (
    <div className="flora">
      <SiteHeader active="discover" />

      <div className={styles.hero}>
        <div className={styles.heroTitle}>
          <span className={styles.eyebrow}>Campus collection</span>
          <h1>Discover plants</h1>
        </div>
        <SearchBar query={query} onQuery={setQuery} mode={mode} onMode={setMode} />
      </div>

      <div className={`${styles.body} ${filtersOpen ? styles.bodyWithFilters : ""}`}>
        {filtersOpen && <FilterSidebar {...filterProps} />}

        <div className={styles.results}>
          <div className={styles.toolbar}>
            <span className={styles.count}>
              <b>{loading ? "…" : items.length}</b> {countWord}
            </span>
            <div className={styles.tools}>
              <button
                type="button"
                className={`${styles.toolBtn} ${filtersOpen ? styles.filterBtnOpen : ""}`}
                onClick={() => setFiltersOpen((open) => !open)}
                aria-expanded={filtersOpen}
              >
                <i className="bi bi-sliders"></i>
                {filtersOpen ? "Hide filters" : "Filters"}
                {chips.length > 0 && <span className={styles.filterCount}>{chips.length}</span>}
              </button>
              <button type="button" className={styles.toolBtn} onClick={toggleSort}>
                <i className="bi bi-arrow-down-up"></i>
                {sortLabel}
              </button>
              <div className={styles.viewSwitch} role="group" aria-label="View">
                <button
                  type="button"
                  className={`${styles.viewBtn} ${view === "grid" ? styles.viewOn : ""}`}
                  onClick={() => setView("grid")}
                  title="Grid"
                  aria-label="Grid view"
                  aria-pressed={view === "grid"}
                >
                  <i className="bi bi-grid"></i>
                </button>
                <button
                  type="button"
                  className={`${styles.viewBtn} ${view === "list" ? styles.viewOn : ""}`}
                  onClick={() => setView("list")}
                  title="List"
                  aria-label="List view"
                  aria-pressed={view === "list"}
                >
                  <i className="bi bi-list-ul"></i>
                </button>
              </div>
            </div>
          </div>

          {hasFilter && (
            <div className={styles.chips}>
              {chips.map((chip) => (
                <button key={`${chip.rank}-${chip.value}`} type="button" className={styles.chip} onClick={chip.remove}>
                  <span className={styles.chipRank}>{chip.rank}:</span>
                  <span className={styles.chipValue}>{chip.value}</span>
                  <i className="bi bi-x"></i>
                </button>
              ))}
            </div>
          )}

          {results}
        </div>
      </div>
    </div>
  );
}
