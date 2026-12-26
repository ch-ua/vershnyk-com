type Call = {table: string; op: "select" | "insert" | "update"; payload?: unknown; filters: unknown[][]};
type Result = {data?: unknown; error?: {message: string} | null};

/** Minimal stand-in for the Supabase client: records every query, never touches the network. */
export function fakeSupabase({user = null, results = {}}: {user?: {id: string; email?: string} | null; results?: Record<string, Result>} = {}) {
  const calls: Call[] = [];
  const uploads: string[] = [];
  const from = (table: string) => {
    const call: Call = {table, op: "select", filters: []};
    calls.push(call);
    const finish = async () => ({data: null, error: null, ...results[`${table}.${call.op}`]});
    const query = {
      // .select() after .insert() only asks for the inserted row back
      select: () => query,
      insert: (payload: unknown) => { call.op = "insert"; call.payload = payload; return query; },
      update: (payload: unknown) => { call.op = "update"; call.payload = payload; return query; },
      eq: (...args: unknown[]) => { call.filters.push(["eq", ...args]); return query; },
      in: (...args: unknown[]) => { call.filters.push(["in", ...args]); return query; },
      is: (...args: unknown[]) => { call.filters.push(["is", ...args]); return query; },
      single: finish,
      maybeSingle: finish,
      then: (resolve: (value: unknown) => unknown, reject: (reason: unknown) => unknown) => finish().then(resolve, reject)
    };
    return query;
  };
  return {
    calls,
    uploads,
    writes: () => calls.filter(c => c.op !== "select"),
    client: {
      auth: {getUser: async () => ({data: {user}, error: null})},
      from,
      storage: {from: () => ({upload: async (path: string) => { uploads.push(path); return {error: null}; }})}
    }
  };
}

export function form(fields: Record<string, string | File | (string | File)[]>) {
  const data = new FormData();
  for (const [key, value] of Object.entries(fields)) for (const v of [value].flat()) data.append(key, v);
  return data;
}
