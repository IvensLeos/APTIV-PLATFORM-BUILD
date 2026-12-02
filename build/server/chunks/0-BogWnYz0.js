import { l as logLine } from './log-Dpp269sc.js';
import { c as connectDB } from './db-BvaPBFyI.js';
import { e as ensureFinishProcesses, F as FINISH_ROUTE, a as FINISH_ROUTES } from './plantAreas-DImca8Fn.js';
import { l as loadActiveRules, r as ruleKey } from './transitFailures-Bq6fo8PD.js';
import './shared-server-9-2j12mp.js';
import 'mongodb';
import './pieceLevel-BmbEWXAQ.js';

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
const component = async () => component_cache ??= (await import('./_layout.svelte-DwpUj7ag.js')).default;
const server_id = "src/routes/+layout.server.js";
const imports = ["_app/immutable/nodes/0.CiyTI_D2.js","_app/immutable/chunks/C3H-Fmgv.js","_app/immutable/chunks/7c3xvLyf.js","_app/immutable/chunks/DHw-IyYA.js","_app/immutable/chunks/DPuxT5F8.js","_app/immutable/chunks/CVuD5H3X.js","_app/immutable/chunks/CVE7Wu_6.js","_app/immutable/chunks/CuyqONxg.js","_app/immutable/chunks/HvCDUZpD.js","_app/immutable/chunks/BVp366ZT.js","_app/immutable/chunks/4Fq0-BUL.js","_app/immutable/chunks/CN3hqW1I.js","_app/immutable/chunks/B-X_1Iv4.js"];
const stylesheets = ["_app/immutable/assets/0.Bdwso5vn.css"];
const fonts = [];

export { component, fonts, imports, index, _layout_server as server, server_id, stylesheets };
//# sourceMappingURL=0-BogWnYz0.js.map
