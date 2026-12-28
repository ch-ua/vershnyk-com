import {beforeEach, describe, expect, it, vi} from "vitest";
import {createRequest} from "@/app/konto/anfrage/actions";
import {cancelRequest} from "@/app/konto/cancelRequest";
import {setRequestStatus, updateRequest} from "@/app/admin/anfragen/actions";
import {createClient} from "@/lib/supabase/server";
import {fakeSupabase, form} from "./helpers/supabase";

vi.mock("@/lib/supabase/server", () => ({createClient: vi.fn()}));
vi.mock("next/cache", () => ({revalidatePath: vi.fn()}));
// Like the real redirect(), this one stops the action by throwing.
vi.mock("next/navigation", () => ({redirect: (url: string) => { throw new Error("REDIRECT " + decodeURIComponent(url)); }}));

const customer = {id: "user-1", email: "kunde@example.com"};
const fetchMock = vi.fn();

function use(options: Parameters<typeof fakeSupabase>[0]) {
  const db = fakeSupabase(options);
  vi.mocked(createClient).mockResolvedValue(db.client as never);
  return db;
}

beforeEach(() => {
  vi.stubEnv("RESEND_API_KEY", "");
  fetchMock.mockReset().mockResolvedValue(new Response("{}"));
  vi.stubGlobal("fetch", fetchMock);
});

describe("createRequest", () => {
  const saved = {"requests.insert": {data: {id: "req-1"}}};

  it("sends visitors who are not logged in to the login page", async () => {
    const db = use({user: null});
    await expect(createRequest(form({service: "Zaunmontage"}))).rejects.toThrow("REDIRECT /login");
    expect(db.writes()).toEqual([]);
  });

  it("requires at least one service", async () => {
    const db = use({user: customer});
    await expect(createRequest(form({description: "Hallo"}))).rejects.toThrow("mindestens eine Leistung");
    expect(db.writes()).toEqual([]);
  });

  it("saves the request for the logged-in customer", async () => {
    const db = use({user: customer, results: saved});
    await expect(createRequest(form({service: ["Zaunmontage", "Gartenpflege"], description: "Zaun", street: "Weg 1", postal_code: "87700", city: "Memmingen", preferred_date: "2027-03-19"}))).rejects.toThrow("REDIRECT /konto?sent=1");
    expect(db.writes()).toHaveLength(1);
    expect(db.writes()[0]).toMatchObject({table: "requests", op: "insert", payload: {
      user_id: "user-1", service: "Zaunmontage, Gartenpflege", description: "Zaun", address: "Weg 1, 87700 Memmingen", preferred_date: "2027-03-19", whatsapp_phone: null
    }});
  });

  it("stores no more than 8 photos and skips those over 10 MB", async () => {
    const db = use({user: customer, results: saved});
    const small = (i: number) => new File(["x"], `foto${i}.JPG`, {type: "image/jpeg"});
    const big = new File([new Uint8Array(10485761)], "gross.jpg", {type: "image/jpeg"});
    await expect(createRequest(form({service: "Zaunmontage", photos: [big, ...Array.from({length: 9}, (_, i) => small(i))]}))).rejects.toThrow("sent=1");
    expect(db.uploads).toHaveLength(7);
    for (const path of db.uploads) expect(path).toMatch(/^user-1\/req-1\/\d+-\d\.jpg$/);
  });

  it("notifies the owner by email, and still succeeds if the email fails", async () => {
    vi.stubEnv("RESEND_API_KEY", "test-key");
    vi.spyOn(console, "error").mockImplementation(() => {});
    fetchMock.mockRejectedValue(new Error("offline"));
    use({user: customer, results: saved});
    await expect(createRequest(form({service: "Zaunmontage"}))).rejects.toThrow("REDIRECT /konto?sent=1");
    expect(fetchMock).toHaveBeenCalledOnce();
    expect(JSON.parse(fetchMock.mock.calls[0][1].body).to).toEqual(["info@vershnyk.com"]);
  });

  it("shows an error and sends no email when saving fails", async () => {
    vi.stubEnv("RESEND_API_KEY", "test-key");
    use({user: customer, results: {"requests.insert": {error: {message: "kaputt"}}}});
    await expect(createRequest(form({service: "Zaunmontage"}))).rejects.toThrow("REDIRECT /konto/anfrage?error=kaputt");
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe("cancelRequest", () => {
  it("only touches the customer's own, still open request", async () => {
    const db = use({user: customer});
    await cancelRequest(form({request_id: "req-1"}));
    expect(db.writes()).toEqual([{table: "requests", op: "update", payload: {status: "cancelled"}, filters: [["eq", "id", "req-1"], ["eq", "user_id", "user-1"], ["in", "status", ["new", "reviewing"]]]}]);
  });

  it("rejects visitors who are not logged in", async () => {
    const db = use({user: null});
    await expect(cancelRequest(form({request_id: "req-1"}))).rejects.toThrow("Nicht angemeldet");
    expect(db.writes()).toEqual([]);
  });
});

describe("admin actions", () => {
  const admin = {"profiles.select": {data: {role: "admin"}}};

  it.each([["updateRequest", updateRequest], ["setRequestStatus", setRequestStatus]])("%s is closed to customers", async (_, action) => {
    const db = use({user: customer, results: {"profiles.select": {data: {role: "customer"}}}});
    await expect(action(form({id: "req-1", status: "done"}))).rejects.toThrow("Kein Adminzugang");
    expect(db.writes()).toEqual([]);
  });

  it("rejects unknown statuses", async () => {
    const db = use({user: customer, results: admin});
    await expect(setRequestStatus(form({id: "req-1", status: "bezahlt"}))).rejects.toThrow("Ungültiger Status");
    expect(db.writes()).toEqual([]);
  });

  it.each([["480,50", 480.5], ["1200", 1200], ["", null], ["abc", null]])("stores the offer amount %j as %j", async (input, expected) => {
    const db = use({user: customer, results: admin});
    await expect(updateRequest(form({id: "req-1", status: "offered", offer_amount: input}))).rejects.toThrow("REDIRECT /admin/anfragen/req-1?saved=1");
    expect(db.writes()[0]).toMatchObject({payload: {status: "offered", offer_amount: expected}, filters: [["eq", "id", "req-1"]]});
  });
});
