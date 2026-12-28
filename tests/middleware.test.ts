import {createServerClient} from "@supabase/ssr";
import {NextRequest} from "next/server";
import {expect, it, vi} from "vitest";
import {config, middleware} from "@/middleware";
import {fakeSupabase} from "./helpers/supabase";

vi.mock("@supabase/ssr", () => ({createServerClient: vi.fn()}));

async function visit(options: Parameters<typeof fakeSupabase>[0]) {
  vi.mocked(createServerClient).mockReturnValue(fakeSupabase(options).client as never);
  return middleware(new NextRequest("https://www.vershnyk.com/admin/anfragen"));
}

it("covers the whole admin area", () => {
  expect(config.matcher).toEqual(["/admin/:path*"]);
});

it("sends visitors who are not logged in to the admin login", async () => {
  expect((await visit({user: null})).headers.get("location")).toBe("https://www.vershnyk.com/admin-login");
});

it("sends customers to their own account", async () => {
  const response = await visit({user: {id: "u"}, results: {"profiles.select": {data: {role: "customer"}}}});
  expect(response.headers.get("location")).toBe("https://www.vershnyk.com/konto");
});

it("lets admins through", async () => {
  const response = await visit({user: {id: "u"}, results: {"profiles.select": {data: {role: "admin"}}}});
  expect(response.headers.get("location")).toBeNull();
  expect(response.status).toBe(200);
});
