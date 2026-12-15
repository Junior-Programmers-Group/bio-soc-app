/** How a plant grows. Stored as plain text in species.growthHabit, several separated by commas; empty means not recorded. */
export const GROWTH_HABITS = ["Tree", "Shrub", "Grass", "Vine", "Herbaceous"] as const;
export type GrowthHabit = (typeof GROWTH_HABITS)[number];

/** The habits a stored text stands for, ignoring case and unknown words, in the order above. */
export const habitsOf = (text?: string): GrowthHabit[] => {
  const words = (text ?? "").split(",").map((word) => word.trim().toLowerCase());
  return GROWTH_HABITS.filter((habit) => words.includes(habit.toLowerCase()));
};

/** The text stored for a set of habits. */
export const habitText = (habits: GrowthHabit[]): string => habits.join(", ");
