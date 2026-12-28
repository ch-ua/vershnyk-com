import {beforeEach, describe, expect, it, vi} from "vitest";
import {GET} from "@/app/api/calendar/route";

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), {status});
const isGoogle = (url: unknown) => String(url).startsWith("https://www.googleapis.com/");

beforeEach(() => {
  vi.stubEnv("GOOGLE_CALENDAR_SERVICE_ACCOUNT_EMAIL", "");
  vi.stubEnv("GOOGLE_CALENDAR_SERVICE_ACCOUNT_PRIVATE_KEY", "");
  vi.stubEnv("GOOGLE_CALENDAR_API_KEY", "test-key");
  vi.spyOn(console, "error").mockImplementation(() => {});
});

async function withEvents(...items: unknown[]) {
  vi.stubGlobal("fetch", vi.fn(async () => json({items})));
  return (await GET()).json();
}
const timed = (start: string, end: string) => ({start: {dateTime: start}, end: {dateTime: end}});

describe("Google Calendar", () => {
  it("treats the end date of all-day events as exclusive", async () => {
    const data = await withEvents({start: {date: "2027-03-19"}, end: {date: "2027-03-21"}});
    expect(data.busy).toEqual(["2027-03-19", "2027-03-20"]);
    expect(data.partial).toEqual({});
  });

  it("splits days into morning and afternoon at 12:00 Berlin time, winter and summer", async () => {
    const data = await withEvents(
      timed("2027-01-12T10:00:00Z", "2027-01-12T11:00:00Z"), // 11–12 CET
      timed("2027-01-13T11:00:00Z", "2027-01-13T12:00:00Z"), // 12–13 CET
      timed("2027-07-13T10:00:00Z", "2027-07-13T11:00:00Z")  // 12–13 CEST
    );
    expect(data.partial).toEqual({"2027-01-12": "am", "2027-01-13": "pm", "2027-07-13": "pm"});
    expect(data.busy).toEqual([]);
  });

  it("marks a day busy when separate events fill both halves", async () => {
    const data = await withEvents(timed("2027-01-12T08:00:00Z", "2027-01-12T09:00:00Z"), timed("2027-01-12T14:00:00Z", "2027-01-12T15:00:00Z"));
    expect(data.busy).toEqual(["2027-01-12"]);
  });

  it("ignores cancelled events", async () => {
    const data = await withEvents({status: "cancelled", start: {date: "2027-03-19"}, end: {date: "2027-03-20"}});
    expect(data).toMatchObject({busy: [], partial: {}, eventCount: 0});
  });

  it("reads all result pages", async () => {
    vi.stubGlobal("fetch", vi.fn(async (url: URL) => url.searchParams.get("pageToken")
      ? json({items: [{start: {date: "2027-03-20"}, end: {date: "2027-03-21"}}]})
      : json({items: [{start: {date: "2027-03-19"}, end: {date: "2027-03-20"}}], nextPageToken: "2"})));
    expect((await (await GET()).json()).busy).toEqual(["2027-03-19", "2027-03-20"]);
  });
});

describe("Apps Script fallback", () => {
  it("is used when Google fails, and drops invalid entries", async () => {
    vi.stubGlobal("fetch", vi.fn(async (url: unknown) => isGoogle(url) ? json({}, 500)
      : json({busy: ["2027-03-20", "2027-03-19", "2027-03-19"], partial: {"2027-03-22": "am", "2027-03-23": "x", kaputt: "pm"}})));
    const data = await (await GET()).json();
    expect(data).toMatchObject({source: "google-apps-script", busy: ["2027-03-19", "2027-03-20"], partial: {"2027-03-22": "am"}});
  });

  it("answers 502 instead of an empty calendar when both sources fail", async () => {
    vi.stubGlobal("fetch", vi.fn(async (url: unknown) => isGoogle(url) ? json({}, 500) : json({error: "x"})));
    const response = await GET();
    expect(response.status).toBe(502);
    expect(await response.json()).not.toHaveProperty("busy");
  });
});
