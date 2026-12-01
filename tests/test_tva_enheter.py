"""Två enheter med samma konto: två separata webbläsare som delar ett simulerat Supabase.
Den ena är offline en stund och loggar ett pass medan den andra loggar mat; efteråt har båda allt."""
import json

from conftest import open_app, start, go
from test_app import SB_CONFIG, prof, open_ex

# Samma gränssnitt som Supabase-klienten, men datan ligger hos testet (window.__shared), så att båda
# webbläsarna ser samma moln. Revisionskontrollen (_rev) fungerar som i den riktiga databasen.
MOCK = r"""
const call = (op, a) => window.__shared(op, a);
window.supabase = { createClient: () => ({
  auth: {
    session: JSON.parse(sessionStorage.getItem('sess') || 'null'),
    async getSession() { return { data: { session: this.session } }; },
    async signInWithOtp() { return { error: null }; },
    async verifyOtp({ email, token }) { if (token !== '123456') return { error: { message: 'fel' } };
      this.session = { user: { id: 'u1', email } }; sessionStorage.setItem('sess', JSON.stringify(this.session)); return { error: null }; },
    async signOut() { this.session = null; sessionStorage.removeItem('sess'); return { error: null }; },
  },
  async rpc() { return { data: null, error: { message: 'saknas i testet' } }; },
  from: table => ({
    select: () => {
      const run = ids => call('select', { table, ids }).then(data => ({ data, error: null }));
      const res = run(null);
      res.in = (k, ids) => { const n = run(ids); n.eq = () => n; return n; };
      res.eq = () => res;
      return res;
    },
    upsert: async row => { await call('upsert', { table, row }); return { error: null }; },
    insert: async row => call('insert', { table, row }),
    update: row => { const f = {}; const q = { eq(k, v) { f[k] = v; return q; }, is(k, v) { f[k] = v; return q; },
      async select() { return { data: await call('update', { table, row, f }), error: null }; } }; return q; },
    delete: () => { const f = {}; const q = { eq(k, v) { f[k] = v; return q; }, is(k, v) { f[k] = v; return q; },
      then(resolve) { return call('delete', { table, f }).then(() => ({ error: null })).then(resolve); } }; return q; },
  }),
}) };
"""


def shared_cloud():
    db = {}

    def handler(source, op, a):
        if a.get("table") != "driv_docs":
            return {"error": None} if op == "insert" else []
        if op == "select":
            return [{"id": k, "data": json.loads(json.dumps(v))} for k, v in db.items() if a["ids"] is None or k in a["ids"]]
        if op == "upsert":
            db[a["row"]["id"]] = a["row"]["data"]
        elif op == "insert":
            if a["row"]["id"] in db:
                return {"error": {"code": "23505"}}
            db[a["row"]["id"]] = a["row"]["data"]
            return {"error": None}
        elif op == "update":
            i, rev = a["f"].get("id"), a["f"].get("data->>_rev")
            if i not in db or ("data->>_rev" in a["f"] and (db[i].get("_rev") or None) != rev):
                return []
            db[i] = a["row"]["data"]
            return [{"id": i}]
        elif op == "delete":
            i = a["f"].get("id")
            if i in db and ("data->>_rev" not in a["f"] or (db[i].get("_rev") or None) == a["f"]["data->>_rev"]):
                del db[i]
        return None
    return db, handler


def device(browser, base_url, handler):
    ctx = browser.new_context(viewport={"width": 390, "height": 844})
    ctx.route("**/config.js", lambda r: r.fulfill(body=SB_CONFIG, content_type="application/javascript"))
    ctx.route("https://exempel.supabase.co/**", lambda r: r.abort())
    ctx.expose_binding("__shared", lambda source, op, a: handler(source, op, a))
    pg = ctx.new_page()
    pg.base_url = base_url
    errors = []
    pg.on("pageerror", lambda e: errors.append(str(e)))
    return ctx, pg, errors


def synced(pg):
    pg.wait_for_function("account.step === 'in' && cloud.status === 'cloud' && !cloud.pushing")


def test_tva_enheter_offline_och_tillbaka(browser, base_url):
    db, handler = shared_cloud()
    ctx_a, a, err_a = device(browser, base_url, handler)
    ctx_b, b, err_b = device(browser, base_url, handler)
    try:
        # Mobilen: schema, frukost och inloggning
        start(a, MOCK)
        a.evaluate("day().food.push({name:'Gröt',kcal:300,protein:10}); save()")
        prof(a, "konto")
        a.fill("#acctemail", "test@exempel.se")
        a.click("[data-sendcode]")
        a.fill("#acctcode", "123456")
        a.click("[data-verifycode]")
        synced(a)
        a.wait_for_function("cloud.status === 'cloud'")
        assert any(k.startswith("m-") for k in db) and "settings" in db

        # Datorn: ny webbläsare, loggar in från startsidan och får samma schema och frukost
        open_app(b, MOCK)
        b.click('[data-welcomelogin="login"]')
        b.fill("#acctemail", "test@exempel.se")
        b.click("[data-sendcode]")
        b.fill("#acctcode", "123456")
        b.click("[data-verifycode]")
        b.wait_for_function("account.step === 'in' && S.setupDone && (S.log[TODAY] || {food: []}).food.some(f => f.name === 'Gröt')")
        assert b.evaluate("S.plan.days.map(d => d.id)") == a.evaluate("S.plan.days.map(d => d.id)")

        # Mobilen tappar täckningen och loggar ett set; under tiden loggar datorn lunch
        a.evaluate("cloud.col = null")
        go(a, "pass")
        open_ex(a, "bankpress")
        a.click('[data-ok=bankpress][data-i="0"]')
        b.evaluate("day().food.push({name:'Lax',kcal:500,protein:40}); save()")
        # Ändringar skickas med en kort fördröjning: vänta tills lunchen finns i molnet
        today = b.evaluate("TODAY")
        for _ in range(100):
            m = db.get("m-" + today[:7], {})
            if any(f["name"] == "Lax" for f in m.get("days", {}).get(today, {}).get("food", [])):
                break
            b.wait_for_timeout(100)
        else:
            raise AssertionError("Lunchen kom aldrig upp i molnet")
        synced(b)

        # Mobilen får täckning igen: passet skickas upp och lunchen kommer ned
        a.evaluate("connectSupabase()")
        a.wait_for_function("!cloud.pushing && S.log[TODAY].food.length === 2 && workoutsOn(TODAY).length === 1")
        synced(a)
        # Datorn hämtar igen och har allt
        b.evaluate("connectSupabase()")
        b.wait_for_function("!cloud.pushing && workoutsOn(TODAY).length === 1 && S.log[TODAY].food.length === 2")
        for pg in (a, b):
            assert sorted(f["name"] for f in pg.evaluate("S.log[TODAY].food")) == ["Gröt", "Lax"]
            assert pg.evaluate("workoutsOn(TODAY)[0].sets.bankpress[0].ok") is True

        # Datorn tar bort lunchen medan mobilen är offline; mobilens gamla kopia får inte ta tillbaka den
        a.evaluate("cloud.col = null")
        b.evaluate("day().food.splice(day().food.findIndex(f => f.name === 'Lax'), 1); save()")
        for _ in range(100):
            m = db.get("m-" + today[:7], {})
            if not any(f["name"] == "Lax" for f in m.get("days", {}).get(today, {}).get("food", [])):
                break
            b.wait_for_timeout(100)
        else:
            raise AssertionError("Borttagningen kom aldrig upp i molnet")
        a.evaluate("day().food.push({name:'Kvarg',kcal:180,protein:30}); save()")
        a.evaluate("connectSupabase()")
        a.wait_for_function("!cloud.pushing && S.log[TODAY].food.some(f => f.name === 'Kvarg') && !S.log[TODAY].food.some(f => f.name === 'Lax')")
        synced(a)
        b.evaluate("connectSupabase()")
        b.wait_for_function("!cloud.pushing && S.log[TODAY].food.some(f => f.name === 'Kvarg')")
        for pg in (a, b):
            assert sorted(f["name"] for f in pg.evaluate("S.log[TODAY].food")) == ["Gröt", "Kvarg"]
        assert not err_a and not err_b, (err_a, err_b)
    finally:
        ctx_a.close()
        ctx_b.close()
