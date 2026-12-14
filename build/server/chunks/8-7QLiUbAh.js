import { r as requireRole } from './access-DAZySCgG.js';
import { c as connectDB } from './db-Cde7w2Wn.js';
import { b as revokeFailureRule, c as reopenLevelReview, e as acceptValidRule, f as confirmFailureRule, d as divertMatching, l as loadActiveRules, g as loadFailureReview } from './transitFailures-D3tUGdxu.js';
import { f as fail } from './index-CRFfcpCQ.js';
import './shared-server-9-2j12mp.js';
import './log-Dpp269sc.js';
import 'mongodb';
import './pieceLevel-BiLKA34z.js';
import './plantAreas-Cto66wSw.js';
import './index-DBqjc0Yf.js';

//#region src/routes/admin/failure-review/+page.server.js
var PART = /^[0-9]{8}$/;
function readPair(formData) {
	return {
		part: String(formData.get("part") || "").trim(),
		process: String(formData.get("process") || "").trim().toUpperCase()
	};
}
var load = async ({ locals }) => {
	requireRole(locals, ["SUPERVISOR", "ADMIN"]);
	const db = await connectDB();
	await divertMatching(db, await loadActiveRules(db));
	return await loadFailureReview(db);
};
var actions = {
	confirm: async ({ request, locals }) => {
		requireRole(locals, ["SUPERVISOR", "ADMIN"]);
		const formData = await request.formData();
		const { part, process } = readPair(formData);
		const error = String(formData.get("error") || "").trim();
		if (!PART.test(part) || !process || !error) return fail(400, { message: "Part, process, and an error note are required." });
		return {
			confirmed: true,
			part,
			process,
			moved: await confirmFailureRule(await connectDB(), {
				part,
				process,
				error
			})
		};
	},
	accept: async ({ request, locals }) => {
		requireRole(locals, ["SUPERVISOR", "ADMIN"]);
		const { part, process } = readPair(await request.formData());
		if (!PART.test(part) || !process) return fail(400, { message: "Part and process are required." });
		await acceptValidRule(await connectDB(), {
			part,
			process
		});
		return {
			accepted: true,
			part,
			process
		};
	},
	reopen: async ({ request, locals }) => {
		requireRole(locals, ["SUPERVISOR", "ADMIN"]);
		const { part, process } = readPair(await request.formData());
		if (!PART.test(part) || !process) return fail(400, { message: "Part and process are required." });
		await reopenLevelReview(await connectDB(), {
			part,
			process
		});
		return {
			reopened: true,
			part,
			process
		};
	},
	revoke: async ({ request, locals }) => {
		requireRole(locals, ["SUPERVISOR", "ADMIN"]);
		const { part, process } = readPair(await request.formData());
		if (!PART.test(part) || !process) return fail(400, { message: "Part and process are required." });
		return {
			revoked: true,
			part,
			process,
			moved: await revokeFailureRule(await connectDB(), {
				part,
				process
			})
		};
	}
};

var _page_server = /*#__PURE__*/Object.freeze({
	__proto__: null,
	actions: actions,
	load: load
});

const index = 8;
let component_cache;
const component = async () => component_cache ??= (await import('./_page.svelte-BnjLFLZO.js')).default;
const server_id = "src/routes/admin/failure-review/+page.server.js";
const imports = ["_app/immutable/nodes/8.XDXrop25.js","_app/immutable/chunks/B4UMzVJC.js","_app/immutable/chunks/DeHKAnn9.js","_app/immutable/chunks/BcmrTudh.js","_app/immutable/chunks/0_cbglFu.js","_app/immutable/chunks/DvcP6S43.js","_app/immutable/chunks/3bfzTCuz.js"];
const stylesheets = [];
const fonts = [];

export { component, fonts, imports, index, _page_server as server, server_id, stylesheets };
//# sourceMappingURL=8-7QLiUbAh.js.map
