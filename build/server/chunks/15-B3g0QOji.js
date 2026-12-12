import { c as getShiftBoundariesMinutes } from './shifts-BYGd7DZC.js';
import { g as getOperationalDateUTC, p as parseIsoDateUTC, i as isWeekendUTC } from './plantTime-C7qAh_cg.js';
import { l as logLine } from './log-Dpp269sc.js';
import { c as connectDB } from './db-BvaPBFyI.js';
import { i as isFinishProcess, b as isBuildProcess } from './plantAreas-DImca8Fn.js';
import { i as isHoliday } from './holidays-CLGlgZFg.js';
import { i as isFinishArea } from './finishStations-CqmET-3O.js';
import { n as normalizeLevel } from './pieceLevel-BmbEWXAQ.js';
import { n as netExpected, c as codedFailureMinutes, u as uncodedMinutes, p as programmedMinutes } from './downtime-CL0KXjNT.js';
import './shared-server-9-2j12mp.js';
import 'mongodb';

//#region src/routes/dashboard/[process]/+page.server.js
function rollup(intervals) {
	return (intervals || []).reduce((acc, row) => {
		acc.totalExpected += netExpected(row);
		acc.codedMinutes += codedFailureMinutes(row);
		acc.uncodedMinutes += uncodedMinutes(row);
		acc.programmedMinutes += programmedMinutes(row);
		return acc;
	}, {
		totalExpected: 0,
		codedMinutes: 0,
		uncodedMinutes: 0,
		programmedMinutes: 0
	});
}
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
		const { t09Start, t25Start, t08Start } = getShiftBoundariesMinutes(isSpecialDay);
		const finishMachines = (await db.collection("STATIONS").find({ PROCESS: processName }, { projection: {
			MACHINE: 1,
			AREA: 1
		} }).toArray()).filter((row) => isFinishArea(row.AREA) && row.MACHINE).map((row) => row.MACHINE);
		const basePipeline = [
			{ $match: {
				PROCESS: processName,
				OEEDATE: selectedDateUTC,
				...wantsFinish ? { $or: [{ AREA: "FINISH" }, { MACHINE: { $in: finishMachines } }] } : isFinishProcess(processName) ? {
					MACHINE: { $nin: finishMachines },
					AREA: { $ne: "FINISH" }
				} : {}
			} },
			{ $addFields: { totalMinutes: { $add: [{ $multiply: [{ $hour: "$DATETIME" }, 60] }, { $minute: "$DATETIME" }] } } },
			{ $addFields: { derivedShift: { $cond: [
				{ $and: [{ $gte: ["$totalMinutes", t09Start] }, { $lt: ["$totalMinutes", t25Start] }] },
				"T09",
				{ $cond: [
					{ $and: [{ $gte: ["$totalMinutes", t25Start] }, { $lt: ["$totalMinutes", t08Start] }] },
					"T25",
					"T08"
				] }
			] } } }
		];
		if (selectedShift !== "ALL") basePipeline.push({ $match: { derivedShift: selectedShift } });
		const sharedPipeline = [...basePipeline];
		if (selectedFamily) sharedPipeline.push({ $match: { FAMILY: selectedFamily.toUpperCase() } });
		const detailPipeline = [...sharedPipeline];
		if (selectedType) detailPipeline.push({ $match: { TYPE: selectedType.toUpperCase() } });
		const intervalShape = {
			RATE: "$RATE",
			DURATION: "$DURATION",
			TIME_LOST: "$TIME_LOST",
			TIME_LOST_COMMENT: "$TIME_LOST_COMMENT"
		};
		const [rawStats, rawPareto, rawStreams, latestStamp] = await Promise.all([
			db.collection("OEES").aggregate([
				...detailPipeline,
				{ $group: {
					_id: "$MACHINE",
					totalProduced: { $sum: "$PRODUCED" },
					intervals: { $push: intervalShape },
					families: { $addToSet: "$FAMILY" },
					parts: { $addToSet: "$PARTNUMBER" },
					levels: { $addToSet: "$LEVEL" }
				} },
				{ $sort: { _id: 1 } }
			]).toArray(),
			db.collection("OEES").aggregate([
				...detailPipeline,
				{ $match: {
					TIME_LOST: { $gt: 0 },
					...selectedMachine && { MACHINE: selectedMachine.toUpperCase() }
				} },
				{ $project: { failuresNormalized: { $cond: {
					if: { $isArray: "$TIME_LOST_COMMENT" },
					then: "$TIME_LOST_COMMENT",
					else: [{
						code: "$TIME_LOST_COMMENT",
						minutes: "$TIME_LOST"
					}]
				} } } },
				{ $unwind: "$failuresNormalized" },
				{ $facet: {
					failures: [
						{ $set: { "failuresNormalized.code": { $let: {
							vars: { raw: { $trim: { input: { $ifNull: ["$failuresNormalized.code", ""] } } } },
							in: { $cond: [
								{ $eq: ["$$raw", ""] },
								"Uncoded loss",
								"$$raw"
							] }
						} } } },
						{ $match: {
							"failuresNormalized.minutes": { $gt: 0 },
							$expr: { $not: { $regexMatch: {
								input: "$failuresNormalized.code",
								regex: "^PD-",
								options: "i"
							} } }
						} },
						{ $group: {
							_id: "$failuresNormalized.code",
							mins: { $sum: "$failuresNormalized.minutes" }
						} },
						{ $sort: { mins: -1 } },
						{ $limit: 10 }
					],
					programmed: [{ $match: {
						"failuresNormalized.minutes": { $gt: 0 },
						$expr: { $regexMatch: {
							input: { $ifNull: ["$failuresNormalized.code", ""] },
							regex: "^PD-",
							options: "i"
						} }
					} }, { $group: {
						_id: null,
						mins: { $sum: "$failuresNormalized.minutes" }
					} }]
				} }
			]).toArray(),
			db.collection("OEES").aggregate([...sharedPipeline, { $group: {
				_id: "$TYPE",
				totalProduced: { $sum: "$PRODUCED" },
				intervals: { $push: intervalShape },
				families: { $addToSet: "$FAMILY" },
				machines: { $addToSet: "$MACHINE" }
			} }]).toArray(),
			isLiveDay ? db.collection("SCRAPE_LOGS").find({}).sort({ timestamp: -1 }).limit(1).next() : db.collection("OEES").find({
				PROCESS: processName,
				OEEDATE: selectedDateUTC
			}, { projection: { UPDATED_AT: 1 } }).sort({ UPDATED_AT: -1 }).limit(1).next()
		]);
		const paretoFacet = rawPareto[0] || {
			failures: [],
			programmed: []
		};
		const area = wantsFinish ? "FINISH" : "BUILD";
		const stampSource = isLiveDay ? latestStamp?.timestamp : latestStamp?.UPDATED_AT;
		return {
			processName,
			area,
			selectedDate: selectedDateUTC.toISOString().split("T")[0],
			stats: rawStats.map((s) => {
				const totals = rollup(s.intervals);
				return {
					machine: s._id,
					totalProduced: s.totalProduced,
					totalExpected: totals.totalExpected,
					totalLostTime: totals.codedMinutes + totals.uncodedMinutes,
					codedMinutes: totals.codedMinutes,
					uncodedMinutes: totals.uncodedMinutes,
					programmedMinutes: totals.programmedMinutes,
					families: names(s.families),
					parts: names(s.parts),
					levels: names((s.levels || []).map((level) => normalizeLevel(level)))
				};
			}),
			streams: rawStreams.map((stream) => {
				const totals = rollup(stream.intervals);
				const expected = totals.totalExpected;
				return {
					type: stream._id || "UNASSIGNED",
					totalProduced: stream.totalProduced,
					totalExpected: expected,
					efficiency: expected > 0 ? Math.round(stream.totalProduced / expected * 100) : 0,
					unplannedMinutes: totals.codedMinutes + totals.uncodedMinutes,
					familyCount: names(stream.families).length,
					machineCount: names(stream.machines).length
				};
			}).sort((a, b) => a.efficiency - b.efficiency || a.type.localeCompare(b.type)),
			pareto: (paretoFacet.failures || []).map((p) => ({
				code: p._id,
				minutes: Math.round(p.mins)
			})),
			programmedMinutes: paretoFacet.programmed?.[0]?.mins || 0,
			isLiveDay,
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
			lastSync: null,
			scrapeAt: null
		};
	}
};

var _page_server = /*#__PURE__*/Object.freeze({
	__proto__: null,
	load: load
});

const index = 15;
let component_cache;
const component = async () => component_cache ??= (await import('./_page.svelte-D71rR2Pd.js')).default;
const server_id = "src/routes/dashboard/[process]/+page.server.js";
const imports = ["_app/immutable/nodes/15.BlZTwRYv.js","_app/immutable/chunks/BgrxklCU.js","_app/immutable/chunks/7c3xvLyf.js","_app/immutable/chunks/DHw-IyYA.js","_app/immutable/chunks/DxjVBQPH.js","_app/immutable/chunks/CItELRlb.js","_app/immutable/chunks/DAwUFBWi.js","_app/immutable/chunks/CFVYC1gP.js","_app/immutable/chunks/DZK0GP5G.js","_app/immutable/chunks/CuyqONxg.js","_app/immutable/chunks/HvCDUZpD.js","_app/immutable/chunks/BVp366ZT.js","_app/immutable/chunks/B-X_1Iv4.js"];
const stylesheets = [];
const fonts = [];

export { component, fonts, imports, index, _page_server as server, server_id, stylesheets };
//# sourceMappingURL=15-B3g0QOji.js.map
