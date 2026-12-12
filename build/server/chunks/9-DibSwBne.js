import { l as logLine } from './log-Dpp269sc.js';
import { c as connectDB } from './db-BvaPBFyI.js';
import './shared-server-9-2j12mp.js';
import 'mongodb';

//#region src/routes/admin/health/+page.server.js
/** @type {import('./$types').PageServerLoad} */
var load = async () => {
	try {
		const status = await (await connectDB()).admin().command({ serverStatus: 1 });
		const connections = status.connections || {};
		const mem = status.mem || {};
		const opcounters = status.opcounters || {};
		return { health: {
			status: "ONLINE",
			checkedAt: (/* @__PURE__ */ new Date()).toISOString(),
			version: status.version,
			uptimeSeconds: status.uptime,
			pool: {
				current: connections.current || 0,
				available: connections.available || 0,
				totalCreated: connections.totalCreated || 0,
				active: connections.active || 0
			},
			memory: {
				resident: mem.resident || 0,
				virtual: mem.virtual || 0
			},
			ops: {
				insert: opcounters.insert || 0,
				query: opcounters.query || 0,
				update: opcounters.update || 0,
				delete: opcounters.delete || 0
			},
			pid: status.pid,
			host: status.host
		} };
	} catch (err) {
		console.error(logLine("health", "serverStatus fallido", { command: "serverStatus" }), err);
		return { health: {
			status: "OFFLINE",
			checkedAt: (/* @__PURE__ */ new Date()).toISOString(),
			error: err.message,
			version: null,
			uptimeSeconds: 0,
			pool: {
				current: 0,
				available: 0,
				totalCreated: 0,
				active: 0
			},
			memory: {
				resident: 0,
				virtual: 0
			},
			ops: {
				insert: 0,
				query: 0,
				update: 0,
				delete: 0
			},
			pid: "N/A",
			host: "DISCONNECTED"
		} };
	}
};
/** @type {import('./$types').Actions} */
var actions = { refresh: async () => {
	return { success: true };
} };

var _page_server = /*#__PURE__*/Object.freeze({
	__proto__: null,
	actions: actions,
	load: load
});

const index = 9;
let component_cache;
const component = async () => component_cache ??= (await import('./_page.svelte-CSIVcYHT.js')).default;
const server_id = "src/routes/admin/health/+page.server.js";
const imports = ["_app/immutable/nodes/9.Ox2OOXHS.js","_app/immutable/chunks/BLAarAkR.js","_app/immutable/chunks/BgrxklCU.js","_app/immutable/chunks/7c3xvLyf.js","_app/immutable/chunks/DHw-IyYA.js","_app/immutable/chunks/CFVYC1gP.js","_app/immutable/chunks/CuyqONxg.js","_app/immutable/chunks/B-X_1Iv4.js"];
const stylesheets = [];
const fonts = [];

export { component, fonts, imports, index, _page_server as server, server_id, stylesheets };
//# sourceMappingURL=9-DibSwBne.js.map
