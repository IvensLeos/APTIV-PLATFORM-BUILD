import { g as getOperationalDateUTC, p as parseIsoDateUTC, i as isWeekendUTC } from './plantTime-BJ2QX3WY.js';
import { l as logLine } from './log-Dpp269sc.js';
import { c as connectDB } from './db-Cde7w2Wn.js';
import { l as liveHourToken } from './captureFormat-BUeebaGj.js';
import { b as isFinishProcess, i as isBuildProcess } from './plantAreas-Cto66wSw.js';
import { i as isHoliday } from './holidays-k_-epXg_.js';
import { i as isFinishArea } from './finishStations-BejoPk23.js';
import { n as normalizeLevel } from './pieceLevel-BiLKA34z.js';
import { l as loadActiveRules, r as ruleKey } from './transitFailures-D3tUGdxu.js';
import { u as uncodedMinutes, p as programmedMinutes, c as codedLosses, i as isProgrammedCode } from './downtime-Cg8pRWxM.js';
import { r as reconstructDay, a as rowInCut, s as scoreIntervals, c as closedCutLabel } from './stationCut-4RncVr4i.js';
import './shifts-CgEJP68f.js';
import './shared-server-9-2j12mp.js';
import 'mongodb';
import './familyGroups-CUlfrX2b.js';

//#region src/routes/dashboard/[process]/+page.server.js
function names(values) {
	return [...new Set((values || []).filter(Boolean))].sort((a, b) => String(a).localeCompare(String(b)));
}
/** SCRAPE_LOGS.timestamp and UPDATED_AT store plant wall time in UTC fields. */
function formatPlantClock(value) {
	if (!value) return null;
	const date = new Date(value);
	if (Number.isNaN(date.getTime())) return null;
	return date.toLocaleString("en-US", {
		timeZone: "UTC",
		hour: "numeric",
		minute: "2-digit",
		second: "2-digit"
	});
}
function scrapeAtIso(value) {
	if (!value) return null;
	const date = new Date(value);
	return Number.isNaN(date.getTime()) ? null : date.toISOString();
}
function paretoOf(rows) {
	const map = /* @__PURE__ */ new Map();
	let programmed = 0;
	for (const row of rows) {
		const uncoded = uncodedMinutes(row);
		if (uncoded > 0) map.set("Uncoded loss", (map.get("Uncoded loss") || 0) + uncoded);
		programmed += programmedMinutes(row);
		for (const entry of codedLosses(row)) {
			if (!entry.code || isProgrammedCode(entry.code)) continue;
			map.set(entry.code, (map.get(entry.code) || 0) + entry.minutes);
		}
	}
	return {
		programmed,
		failures: [...map.entries()].map(([code, minutes]) => ({
			code,
			minutes: Math.round(minutes)
		})).sort((a, b) => b.minutes - a.minutes).slice(0, 10)
	};
}
var load = async ({ params, url }) => {
	const { process } = params;
	const processName = process.toUpperCase().replace(/-/g, " ");
	const wantsFinish = url.searchParams.get("area") === "finish" || isFinishProcess(processName) && !isBuildProcess(processName);
	const selectedMachine = url.searchParams.get("machine");
	const selectedShift = url.searchParams.get("shift") || "ALL";
	const selectedFamily = url.searchParams.get("family");
	const selectedType = url.searchParams.get("type");
	const dateParam = url.searchParams.get("date");
	const operationalDay = getOperationalDateUTC();
	const selectedDateUTC = parseIsoDateUTC(dateParam) || operationalDay;
	const isLiveDay = selectedDateUTC.getTime() === operationalDay.getTime();
	try {
		const db = await connectDB();
		let isSpecialDay = isWeekendUTC(selectedDateUTC);
		if (!isSpecialDay) isSpecialDay = await isHoliday(db, selectedDateUTC.toISOString().split("T")[0]);
		const stationDocs = await db.collection("STATIONS").find({ PROCESS: processName }, { projection: {
			MACHINE: 1,
			AREA: 1
		} }).toArray();
		const finishMachines = stationDocs.filter((row) => isFinishArea(row.AREA) && row.MACHINE).map((row) => row.MACHINE);
		const areaMatch = wantsFinish ? { $or: [{ AREA: "FINISH" }, { MACHINE: { $in: finishMachines } }] } : isFinishProcess(processName) ? {
			MACHINE: { $nin: finishMachines },
			AREA: { $ne: "FINISH" }
		} : {};
		const accepted = (await loadActiveRules(db)).filter((rule) => rule.VERDICT === "VALID").map((rule) => ruleKey(rule.PARTNUMBER, rule.PROCESS));
		const liveToken = isLiveDay ? liveHourToken(/* @__PURE__ */ new Date(), isSpecialDay) : "";
		const cut = {
			shift: selectedShift,
			family: selectedFamily ? selectedFamily.toUpperCase() : "",
			isLiveDay,
			liveToken,
			isSpecialDay,
			accepted
		};
		const [intervals, transitFailures, latestStamp] = await Promise.all([
			db.collection("OEES").find({
				PROCESS: processName,
				OEEDATE: selectedDateUTC,
				...areaMatch
			}, { projection: {
				MACHINE: 1,
				FAMILY: 1,
				TYPE: 1,
				LEVEL: 1,
				PARTNUMBER: 1,
				PROCESS: 1,
				PRODUCED: 1,
				RATE: 1,
				DURATION: 1,
				TIME_LOST: 1,
				TIME_LOST_COMMENT: 1,
				DATETIME: 1,
				DISPLAY_ID: 1,
				SERVER_PROCESS: 1,
				IDENTIFIER: 1,
				STATION: 1
			} }).toArray(),
			db.collection("TRANSIT_FAILURES").find({
				OEEDATE: selectedDateUTC,
				MACHINE: { $in: stationDocs.map((row) => row.MACHINE).filter(Boolean) }
			}, { projection: {
				IDENTIFIER: 1,
				DISPLAY_ID: 1,
				PRODUCED: 1,
				DURATION: 1,
				RATE: 1,
				PARTNUMBER: 1,
				PROCESS: 1,
				MACHINE: 1,
				_id: 0
			} }).toArray(),
			isLiveDay ? db.collection("SCRAPE_LOGS").find({
				origin: { $ne: "MANUAL" },
				shift: { $not: { $regex: "_MANUAL$" } }
			}).sort({ timestamp: -1 }).limit(1).next() : db.collection("OEES").find({
				PROCESS: processName,
				OEEDATE: selectedDateUTC
			}, { projection: { UPDATED_AT: 1 } }).sort({ UPDATED_AT: -1 }).limit(1).next()
		]);
		const selectedDate = selectedDateUTC.toISOString().split("T")[0];
		const transitByMachine = /* @__PURE__ */ new Map();
		for (const row of transitFailures) {
			const machine = row.MACHINE || "";
			if (!transitByMachine.has(machine)) transitByMachine.set(machine, []);
			transitByMachine.get(machine).push(row);
		}
		const byMachine = /* @__PURE__ */ new Map();
		for (const row of intervals) {
			const machine = row.MACHINE || "UNASSIGNED";
			if (!byMachine.has(machine)) byMachine.set(machine, []);
			byMachine.get(machine).push(row);
		}
		const filledByMachine = /* @__PURE__ */ new Map();
		for (const [machine, rows] of byMachine) filledByMachine.set(machine, reconstructDay({
			logs: rows,
			transitFailures: transitByMachine.get(machine) || [],
			selectedDate,
			isSpecialDay,
			processName,
			machineName: machine,
			accepted,
			station: rows[0]?.STATION || ""
		}));
		const stationCut = selectedType ? {
			...cut,
			type: selectedType.toUpperCase()
		} : cut;
		const inShift = {
			...stationCut,
			isLiveDay: false,
			liveToken: ""
		};
		const stats = [...filledByMachine.entries()].flatMap(([machine, rows]) => {
			if (!rows.filter((row) => rowInCut(row, inShift)).length) return [];
			const score = scoreIntervals(rows, stationCut);
			const counted = rows.filter((row) => rowInCut(row, stationCut));
			return [{
				machine,
				hasData: score.hasData,
				totalProduced: score.produced,
				totalExpected: score.expected,
				efficiency: score.efficiency,
				totalLostTime: score.unplanned,
				codedMinutes: score.coded,
				uncodedMinutes: score.uncoded,
				programmedMinutes: score.programmed,
				families: names(counted.map((row) => row.FAMILY).filter((name) => name && name !== "N/A" && name !== "-")),
				parts: names(counted.map((row) => row.PARTNUMBER).filter((name) => name && name !== "N/A" && name !== "-")),
				levels: names(counted.map((row) => normalizeLevel(row.LEVEL)))
			}];
		});
		const byType = /* @__PURE__ */ new Map();
		for (const rows of filledByMachine.values()) for (const row of rows) {
			if (row.IS_LEVEL_REVIEW) continue;
			const type = row.TYPE || "UNASSIGNED";
			if (!byType.has(type)) byType.set(type, []);
			byType.get(type).push(row);
		}
		const streamCut = {
			...cut,
			type: ""
		};
		const streams = [...byType.entries()].map(([type, rows]) => {
			const score = scoreIntervals(rows, streamCut);
			const counted = rows.filter((row) => rowInCut(row, streamCut));
			return {
				type,
				hasData: score.hasData,
				totalProduced: score.produced,
				totalExpected: score.expected,
				efficiency: score.efficiency,
				unplannedMinutes: score.unplanned,
				familyCount: names(counted.map((row) => row.FAMILY)).length,
				machineCount: names(counted.map((row) => row.MACHINE)).length
			};
		}).filter((stream) => stream.hasData).sort((a, b) => (a.efficiency ?? 999) - (b.efficiency ?? 999) || a.type.localeCompare(b.type));
		const paretoRows = [];
		for (const [machine, rows] of filledByMachine) {
			if (selectedMachine && machine.toUpperCase() !== selectedMachine.toUpperCase()) continue;
			for (const row of rows) if (rowInCut(row, stationCut)) paretoRows.push(row);
		}
		const pareto = paretoOf(paretoRows);
		const area = wantsFinish ? "FINISH" : "BUILD";
		const stampSource = isLiveDay ? latestStamp?.timestamp : latestStamp?.UPDATED_AT;
		return {
			processName,
			area,
			selectedDate: selectedDateUTC.toISOString().split("T")[0],
			stats,
			streams,
			pareto: pareto.failures,
			programmedMinutes: pareto.programmed,
			isLiveDay,
			isSpecialDay,
			cutLabel: closedCutLabel(isLiveDay, isSpecialDay),
			liveToken,
			lastSync: formatPlantClock(stampSource),
			scrapeAt: scrapeAtIso(stampSource)
		};
	} catch (error) {
		console.error(logLine("dashboard", "carga fallida", {
			process: processName,
			area: wantsFinish ? "FINISH" : "BUILD",
			date: selectedDateUTC.toISOString().slice(0, 10),
			machine: selectedMachine || "ALL",
			shift: selectedShift,
			collection: "OEES"
		}), error);
		return {
			processName,
			area: wantsFinish ? "FINISH" : "BUILD",
			stats: [],
			streams: [],
			pareto: [],
			programmedMinutes: 0,
			selectedDate: selectedDateUTC.toISOString().split("T")[0],
			isLiveDay,
			isSpecialDay: false,
			cutLabel: "Full day",
			liveToken: "",
			lastSync: null,
			scrapeAt: null
		};
	}
};

var _page_server = /*#__PURE__*/Object.freeze({
	__proto__: null,
	load: load
});

const index = 17;
let component_cache;
const component = async () => component_cache ??= (await import('./_page.svelte-D3wWTsAb.js')).default;
const server_id = "src/routes/dashboard/[process]/+page.server.js";
const imports = ["_app/immutable/nodes/17.C7FnC0lk.js","_app/immutable/chunks/DeHKAnn9.js","_app/immutable/chunks/BcmrTudh.js","_app/immutable/chunks/0_cbglFu.js","_app/immutable/chunks/DaZdvyEN.js","_app/immutable/chunks/TWoP20JI.js","_app/immutable/chunks/CzeWCMbU.js","_app/immutable/chunks/DvcP6S43.js","_app/immutable/chunks/Bpptga7U.js","_app/immutable/chunks/3bfzTCuz.js","_app/immutable/chunks/DbQvxvSI.js","_app/immutable/chunks/CVo7AOJ-.js","_app/immutable/chunks/CmgUDtOB.js","_app/immutable/chunks/Da2Mp9wr.js","_app/immutable/chunks/BkCD2ru1.js"];
const stylesheets = [];
const fonts = [];

export { component, fonts, imports, index, _page_server as server, server_id, stylesheets };
//# sourceMappingURL=17-Ba-MeV1v.js.map
