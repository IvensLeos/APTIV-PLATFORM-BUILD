import { l as logLine } from './log-Dpp269sc.js';
import { c as connectDB } from './db-Cde7w2Wn.js';
import './shared-server-9-2j12mp.js';
import 'mongodb';

//#region src/routes/admin/scrapelogs/+page.server.js
var RANGES = {
	"24h": 24,
	"48h": 48,
	"7d": 168
};
var load = async ({ url }) => {
	const serverFilter = url.searchParams.get("server") || "ALL";
	const range = RANGES[url.searchParams.get("range")] ? url.searchParams.get("range") : "48h";
	const hours = RANGES[range];
	const query = {};
	if (serverFilter !== "ALL") query.server = serverFilter.toUpperCase();
	query.timestamp = { $gte: /* @__PURE__ */ new Date(Date.now() - (hours + 8) * 36e5) };
	try {
		return {
			logs: (await (await connectDB()).collection("SCRAPE_LOGS").find(query).sort({ timestamp: -1 }).limit(hours > 48 ? 2500 : 900).toArray()).map((log) => ({
				id: log._id.toString(),
				timestamp: log.timestamp ? log.timestamp.toISOString() : null,
				server: log.server || "UNKNOWN",
				shift: log.shift || "N/A",
				origin: log.origin || (String(log.shift || "").endsWith("_MANUAL") ? "MANUAL" : "CRON"),
				status: log.status || "PENDING",
				message: log.message || "",
				records: Number(log.records) || 0,
				details: {
					upserted: Number(log.details?.upserted) || 0,
					modified: Number(log.details?.modified) || 0
				}
			})),
			currentFilter: serverFilter,
			range
		};
	} catch (error) {
		console.error(logLine("scrapelogs", "carga fallida", {
			collection: "SCRAPE_LOGS",
			server: serverFilter,
			range
		}), error);
		return {
			logs: [],
			currentFilter: serverFilter,
			range,
			error: "Could not load the scrape history."
		};
	}
};

var _page_server = /*#__PURE__*/Object.freeze({
	__proto__: null,
	load: load
});

const index = 13;
let component_cache;
const component = async () => component_cache ??= (await import('./_page.svelte-8LesslbU.js')).default;
const server_id = "src/routes/admin/scrapelogs/+page.server.js";
const imports = ["_app/immutable/nodes/13.DAC3P3DY.js","_app/immutable/chunks/Bpptga7U.js","_app/immutable/chunks/DeHKAnn9.js","_app/immutable/chunks/BcmrTudh.js","_app/immutable/chunks/0_cbglFu.js","_app/immutable/chunks/3bfzTCuz.js"];
const stylesheets = [];
const fonts = [];

export { component, fonts, imports, index, _page_server as server, server_id, stylesheets };
//# sourceMappingURL=13-DDb0yWK5.js.map
