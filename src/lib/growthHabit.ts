/** How a plant grows. Stored as plain text in species.growthHabit; empty means not recorded. */
export const GROWTH_HABITS = ["Tree", "Shrub", "Herbaceous"] as const;
export type GrowthHabit = (typeof GROWTH_HABITS)[number];

/** The habit a stored text stands for, ignoring case, or "" when it is not one of the three. */
export const habitOf = (text?: string): GrowthHabit | "" =>
  GROWTH_HABITS.find((habit) => habit.toLowerCase() === (text ?? "").trim().toLowerCase()) ?? "";
