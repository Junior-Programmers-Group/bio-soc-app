import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { FilterSidebar } from "./Filters";
import type { HabitFilter } from "../../../pages/DiscoverPlants/discoverLogic";

const onHabit = vi.fn();
const open = (habit: HabitFilter) =>
  render(
    <FilterSidebar
      rankFilters={[]}
      statusRows={[{ key: "All", label: "Any status", count: 0 }]}
      status="All"
      onStatus={() => {}}
      nationalRows={[{ key: "All", label: "Any status", count: 0 }]}
      national="All"
      onNational={() => {}}
      habitRows={[
        { key: "Shrub", count: 4 },
        { key: "Vine", count: 2 },
      ]}
      originRows={[{ key: "All", label: "Any origin", count: 0 }]}
      origin="All"
      onOrigin={() => {}}
      habit={habit}
      onHabit={onHabit}
      onRank={() => {}}
      onClear={() => {}}
      hasFilter={habit.length > 0}
      moreOpen={false}
      onToggleMore={() => {}}
    />
  );

const button = (name: RegExp) => screen.getByRole("button", { name });

describe("growth habit filter", () => {
  afterEach(() => {
    cleanup();
    onHabit.mockReset();
  });

  it("adds a habit to the ones already chosen", () => {
    open(["Shrub"]);
    expect(button(/^Shrub/).getAttribute("aria-pressed")).toBe("true");
    expect(button(/^Vine/).getAttribute("aria-pressed")).toBe("false");
    fireEvent.click(button(/^Vine/));
    expect(onHabit).toHaveBeenCalledWith(["Shrub", "Vine"]);
  });

  it("removes a chosen habit when pressed again", () => {
    open(["Shrub", "Vine"]);
    fireEvent.click(button(/^Shrub/));
    expect(onHabit).toHaveBeenCalledWith(["Vine"]);
  });
});
