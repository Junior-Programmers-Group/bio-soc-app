import { describe, expect, it, vi } from "vitest";
import { ClientResponseError, type ListResult } from "pocketbase";
import { IncompleteResponseError, fetchAllPages } from "./fetchAll";

const list = (items: number[], page = 1, totalPages = 1): ListResult<number> => ({
  page,
  perPage: 3,
  totalItems: items.length,
  totalPages,
  items,
});
const fast = { backoff: 0 };

describe("fetchAllPages", () => {
  it("joins every page in order", async () => {
    const pages = [list([1, 2, 3], 1, 3), list([4, 5, 6], 2, 3), list([7], 3, 3)];
    const load = vi.fn(async (page: number) => pages[page - 1]);
    expect(await fetchAllPages(load, fast)).toEqual([1, 2, 3, 4, 5, 6, 7]);
    expect(load).toHaveBeenCalledTimes(3);
  });

  it("returns an empty list when the collection really is empty", async () => {
    expect(await fetchAllPages(async () => list([], 1, 0), fast)).toEqual([]);
  });

  it("tries again when the reply was cut off (an empty object instead of a list)", async () => {
    const load = vi
      .fn()
      .mockResolvedValueOnce({})
      .mockResolvedValueOnce({})
      .mockResolvedValueOnce(list([1, 2]));
    expect(await fetchAllPages(load, fast)).toEqual([1, 2]);
    expect(load).toHaveBeenCalledTimes(3);
  });

  it("says so, instead of showing an empty list, when every try is cut off", async () => {
    const load = vi.fn().mockResolvedValue({});
    await expect(fetchAllPages(load, { ...fast, attempts: 3 })).rejects.toBeInstanceOf(IncompleteResponseError);
    expect(load).toHaveBeenCalledTimes(3);
  });

  it("tries again when the connection drops, and keeps that error if it never recovers", async () => {
    const dropped = new ClientResponseError({ status: 0 });
    const load = vi.fn().mockRejectedValueOnce(dropped).mockResolvedValueOnce(list([9]));
    expect(await fetchAllPages(load, fast)).toEqual([9]);

    const never = vi.fn().mockRejectedValue(dropped);
    await expect(fetchAllPages(never, { ...fast, attempts: 2 })).rejects.toBe(dropped);
    expect(never).toHaveBeenCalledTimes(2);
  });

  it("does not retry an answer from the server, such as 403", async () => {
    const denied = new ClientResponseError({ status: 403 });
    const load = vi.fn().mockRejectedValue(denied);
    await expect(fetchAllPages(load, fast)).rejects.toBe(denied);
    expect(load).toHaveBeenCalledTimes(1);
  });
});
