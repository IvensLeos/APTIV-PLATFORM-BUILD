import { r as requireRole } from './access-DAZySCgG.js';
import { l as logLine } from './log-Dpp269sc.js';
import { c as connectDB } from './db-Cde7w2Wn.js';
import { n as normalizeProcessName, i as isBuildProcess, b as isFinishProcess, F as FINISH_ROUTE, B as BUILD_STREAMS } from './plantAreas-Cto66wSw.js';
import { f as fail } from './index-CRFfcpCQ.js';
import './shared-server-9-2j12mp.js';
import 'mongodb';
import './index-DBqjc0Yf.js';

//#region src/routes/admin/stations/+page.server.js
var STATION_CODE = /^[A-Z0-9][A-Z0-9_-]{0,39}$/;
var MACHINE_NAME = /^[A-Z0-9][A-Z0-9 ._-]{0,79}$/;
var PROCESS_ORDER = [];
for (const step of [...Object.values(BUILD_STREAMS).flat(), ...FINISH_ROUTE]) {
	const name = normalizeProcessName(step);
	if (name && !PROCESS_ORDER.includes(name)) PROCESS_ORDER.push(name);
}
var text$1 = (value) => String(value ?? "").trim().replace(/\s+/g, " ").toUpperCase();
function natural(a, b) {
	return a.localeCompare(b, void 0, {
		numeric: true,
		sensitivity: "base"
	});
}
function processRank(name) {
	const index = PROCESS_ORDER.indexOf(name);
	return index === -1 ? PROCESS_ORDER.length : index;
}
function cleanStation(value) {
	const code = text$1(value).replace(/ /g, "");
	return STATION_CODE.test(code) ? code : "";
}
function cleanMachine(value) {
	const machine = text$1(value);
	return MACHINE_NAME.test(machine) ? machine : "";
}
function routeAreas(processName) {
	const areas = [];
	if (isBuildProcess(processName)) areas.push("BUILD");
	if (isFinishProcess(processName)) areas.push("FINISH");
	return areas;
}
function areaAllowed(processName, area) {
	const areas = routeAreas(processName);
	if (areas.length === 0) return area === "BUILD" || area === "FINISH";
	return areas.includes(area);
}
var load = async ({ locals }) => {
	requireRole(locals, ["SUPERVISOR", "ADMIN"]);
	try {
		const db = await connectDB();
		const since = /* @__PURE__ */ new Date();
		since.setUTCDate(since.getUTCDate() - 21);
		since.setUTCHours(0, 0, 0, 0);
		const rows = await db.collection("STATIONS").find({}).project({
			STATION: 1,
			MACHINE: 1,
			PROCESS: 1,
			AREA: 1
		}).toArray();
		let seen = [];
		try {
			seen = await db.collection("OEES").distinct("STATION", {
				OEEDATE: { $gte: since },
				STATION: { $nin: [null, ""] }
			});
		} catch (error) {
			console.error(logLine("stations", "huecos omitidos", { collection: "OEES" }), error);
		}
		const stations = rows.map((row) => ({
			station: text$1(row.STATION),
			machine: text$1(row.MACHINE),
			process: normalizeProcessName(row.PROCESS),
			area: row.AREA === "FINISH" ? "FINISH" : "BUILD"
		})).filter((row) => row.station && row.machine && row.process).sort((a, b) => processRank(a.process) - processRank(b.process) || natural(a.machine, b.machine) || natural(a.station, b.station));
		const known = new Set(stations.map((row) => row.station));
		const missing = /* @__PURE__ */ new Set();
		for (const value of seen) for (const code of String(value).split(",")) {
			const station = text$1(code);
			if (station && !known.has(station)) missing.add(station);
		}
		return {
			stations,
			processes: [...new Set([...PROCESS_ORDER, ...stations.map((row) => row.process)])].map((name) => ({
				name,
				areas: routeAreas(name)
			})).sort((a, b) => processRank(a.name) - processRank(b.name) || natural(a.name, b.name)),
			missing: [...missing].sort(natural).slice(0, 40)
		};
	} catch (error) {
		console.error(logLine("stations", "carga fallida", { collections: "STATIONS,OEES" }), error);
		return {
			stations: [],
			processes: [],
			missing: [],
			error: "Stations could not be loaded."
		};
	}
};
var actions = {
	save: async ({ request, locals }) => {
		requireRole(locals, ["SUPERVISOR", "ADMIN"]);
		const formData = await request.formData();
		const original = cleanStation(formData.get("original"));
		const station = cleanStation(formData.get("station"));
		const machine = cleanMachine(formData.get("machine"));
		const processName = normalizeProcessName(formData.get("process"));
		const area = text$1(formData.get("area")) === "FINISH" ? "FINISH" : "BUILD";
		if (!station) return fail(400, {
			action: "save",
			error: "Station code must be letters, numbers, _ or -."
		});
		if (!machine) return fail(400, {
			action: "save",
			error: "Machine name must be letters, numbers, spaces, or . _ -."
		});
		if (!processName) return fail(400, {
			action: "save",
			error: "Choose a process."
		});
		if (!areaAllowed(processName, area)) return fail(400, {
			action: "save",
			error: area === "FINISH" ? "That process is not on a Finish route." : "That process belongs to Finish."
		});
		const fields = {
			STATION: station,
			MACHINE: machine,
			PROCESS: processName
		};
		const update = area === "FINISH" ? { $set: {
			...fields,
			AREA: "FINISH"
		} } : {
			$set: fields,
			$unset: { AREA: "" }
		};
		const created = area === "FINISH" ? {
			...fields,
			AREA: "FINISH"
		} : fields;
		try {
			const collection = (await connectDB()).collection("STATIONS");
			const taken = await collection.findOne({ STATION: station }, { projection: { _id: 1 } });
			if (taken && station !== original) return fail(400, {
				action: "save",
				error: "That station code is already mapped."
			});
			if (original) {
				if (!(await collection.updateOne({ STATION: original }, update)).matchedCount) return fail(404, {
					action: "save",
					error: "That station is no longer in the catalog."
				});
			} else if (taken) return fail(400, {
				action: "save",
				error: "That station code is already mapped. Edit it from the list."
			});
			else await collection.insertOne(created);
			return {
				action: "save",
				success: true,
				station,
				machine,
				process: processName,
				area
			};
		} catch (error) {
			if (error?.code === 11e3) return fail(400, {
				action: "save",
				error: "That station code is already mapped."
			});
			return fail(500, {
				action: "save",
				error: `Could not save the station: ${error.message}`
			});
		}
	},
	remove: async ({ request, locals }) => {
		requireRole(locals, ["SUPERVISOR", "ADMIN"]);
		const station = cleanStation((await request.formData()).get("station"));
		if (!station) return fail(400, {
			action: "remove",
			error: "Station code is required."
		});
		try {
			if (!(await (await connectDB()).collection("STATIONS").deleteOne({ STATION: station })).deletedCount) return fail(404, {
				action: "remove",
				error: "That station is no longer in the catalog."
			});
			return {
				action: "remove",
				success: true,
				station
			};
		} catch (error) {
			return fail(500, {
				action: "remove",
				error: `Could not remove the station: ${error.message}`
			});
		}
	}
};

var _page_server = /*#__PURE__*/Object.freeze({
	__proto__: null,
	actions: actions,
	load: load
});

const index = 14;
let component_cache;
const component = async () => component_cache ??= (await import('./_page.svelte-bC90lCIn.js')).default;
const server_id = "src/routes/admin/stations/+page.server.js";
const imports = ["_app/immutable/nodes/14.kDnwqoFR.js","_app/immutable/chunks/B4UMzVJC.js","_app/immutable/chunks/DeHKAnn9.js","_app/immutable/chunks/BcmrTudh.js","_app/immutable/chunks/0_cbglFu.js","_app/immutable/chunks/DvcP6S43.js","_app/immutable/chunks/3bfzTCuz.js","_app/immutable/chunks/CdvU4-f1.js"];
const stylesheets = [];
const fonts = [];

export { component, fonts, imports, index, _page_server as server, server_id, stylesheets };
//# sourceMappingURL=14-D-PYWCYk.js.map
