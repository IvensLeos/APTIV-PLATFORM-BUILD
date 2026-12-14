import { l as logLine } from './log-Dpp269sc.js';
import { c as connectDB } from './db-Cde7w2Wn.js';
import { e as ensureFinishProcesses, F as FINISH_ROUTE, a as FINISH_ROUTES } from './plantAreas-Cto66wSw.js';
import { l as loadActiveRules, r as ruleKey } from './transitFailures-D3tUGdxu.js';
import './shared-server-9-2j12mp.js';
import 'mongodb';
import './pieceLevel-BiLKA34z.js';

//#region src/routes/+layout.server.js
var load = async ({ locals }) => {
	let finishRoute = [...FINISH_ROUTE];
	let finishRoutes = FINISH_ROUTES;
	let acceptedLevels = [];
	try {
		const db = await connectDB();
		if (db) {
			const loaded = await ensureFinishProcesses(db);
			finishRoute = loaded.names;
			finishRoutes = loaded.routes;
			acceptedLevels = (await loadActiveRules(db)).filter((rule) => rule.VERDICT === "VALID").map((rule) => ruleKey(rule.PARTNUMBER, rule.PROCESS));
		}
	} catch (error) {
		console.error(logLine("layout", "ruta finish fallida", {
			collection: "PROCESSES",
			fallback: "FINISH_ROUTE"
		}), error);
	}
	return {
		user: locals.user || null,
		finishRoute,
		finishRoutes,
		acceptedLevels
	};
};

var _layout_server = /*#__PURE__*/Object.freeze({
	__proto__: null,
	load: load
});

const index = 0;
let component_cache;
const component = async () => component_cache ??= (await import('./_layout.svelte-cqjwfHpN.js')).default;
const server_id = "src/routes/+layout.server.js";
const imports = ["_app/immutable/nodes/0.Dq1GhLp6.js","_app/immutable/chunks/DeHKAnn9.js","_app/immutable/chunks/BcmrTudh.js","_app/immutable/chunks/0_cbglFu.js","_app/immutable/chunks/B4UMzVJC.js","_app/immutable/chunks/DvcP6S43.js","_app/immutable/chunks/Bpptga7U.js","_app/immutable/chunks/3bfzTCuz.js","_app/immutable/chunks/Da2Mp9wr.js","_app/immutable/chunks/BkCD2ru1.js","_app/immutable/chunks/CdvU4-f1.js","_app/immutable/chunks/CVo7AOJ-.js","_app/immutable/chunks/CmgUDtOB.js"];
const stylesheets = ["_app/immutable/assets/0.dn2MH34X.css"];
const fonts = [];

export { component, fonts, imports, index, _layout_server as server, server_id, stylesheets };
//# sourceMappingURL=0-CZHmObRa.js.map
