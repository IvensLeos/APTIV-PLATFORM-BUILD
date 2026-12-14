import { c as SHIFT_IDS } from './shifts-CgEJP68f.js';
import { p as parseIsoDateUTC, g as getOperationalDateUTC, i as isWeekendUTC } from './plantTime-BJ2QX3WY.js';
import { c as connectDB } from './db-Cde7w2Wn.js';
import { l as liveHourToken } from './captureFormat-BUeebaGj.js';
import { b as isFinishProcess, i as isBuildProcess } from './plantAreas-Cto66wSw.js';
import { i as isHoliday } from './holidays-k_-epXg_.js';
import { i as isFinishArea } from './finishStations-BejoPk23.js';
import { s as slugSegment } from './capturePath-IwOmvXDD.js';
import { l as loadActiveRules, r as ruleKey } from './transitFailures-D3tUGdxu.js';
import { r as reconstructDay, s as scoreIntervals, c as closedCutLabel } from './stationCut-4RncVr4i.js';
import { r as redirect } from './index-CRFfcpCQ.js';
import './shared-server-9-2j12mp.js';
import './log-Dpp269sc.js';
import 'mongodb';
import './pieceLevel-BiLKA34z.js';
import './downtime-Cg8pRWxM.js';
import './familyGroups-CUlfrX2b.js';
import './index-DBqjc0Yf.js';

//#region src/routes/review/[process]/+page.server.js
var load = async ({ params, url }) => {
	const processName = params.process.toUpperCase().replace(/-/g, " ");
	const canonical = slugSegment(processName);
	if (canonical && params.process !== canonical) redirect(301, `/review/${canonical}${url.search}`);
	const db = await connectDB();
	const stationDocs = await db.collection("STATIONS").find({ PROCESS: processName }, { projection: {
		MACHINE: 1,
		AREA: 1
	} }).toArray();
	const wantsFinish = url.searchParams.get("area") === "finish" || isFinishProcess(processName) && !isBuildProcess(processName);
	const names = [...new Set(stationDocs.filter((row) => isFinishArea(row.AREA) === wantsFinish).map((row) => row.MACHINE).filter(Boolean))];
	const dateUTC = parseIsoDateUTC(url.searchParams.get("date")) || getOperationalDateUTC();
	const selectedDate = dateUTC.toISOString().split("T")[0];
	const holidayPromise = isHoliday(db, selectedDate);
	const machineStats = await db.collection("STATIONS").aggregate([
		{ $match: {
			PROCESS: processName,
			MACHINE: { $in: names }
		} },
		{ $group: {
			_id: "$MACHINE",
			stations: { $addToSet: "$STATION" }
		} },
		{ $lookup: {
			from: "OEES",
			let: { machineName: "$_id" },
			pipeline: [{ $match: { $expr: { $and: [{ $eq: ["$MACHINE", "$$machineName"] }, { $eq: ["$OEEDATE", dateUTC] }] } } }, { $sort: { DATETIME: -1 } }],
			as: "allDayRecords"
		} },
		{ $project: {
			name: "$_id",
			stations: 1,
			currentServerProcess: { $ifNull: [{ $arrayElemAt: ["$allDayRecords.SERVER_PROCESS", 0] }, "N/A"] },
			currentFamily: { $ifNull: [{ $arrayElemAt: ["$allDayRecords.FAMILY", 0] }, "NO DATA"] },
			produced: { $sum: "$allDayRecords.PRODUCED" },
			expected: { $sum: "$allDayRecords.RATE" },
			intervals: { $map: {
				input: "$allDayRecords",
				as: "r",
				in: {
					minutes: { $add: [{ $multiply: [{ $ifNull: [{ $hour: "$$r.DATETIME" }, 0] }, 60] }, { $ifNull: [{ $minute: "$$r.DATETIME" }, 0] }] },
					produced: { $ifNull: ["$$r.PRODUCED", 0] },
					expected: { $ifNull: ["$$r.RATE", 0] },
					duration: { $ifNull: ["$$r.DURATION", 0] },
					timeLost: { $ifNull: ["$$r.TIME_LOST", 0] },
					comment: "$$r.TIME_LOST_COMMENT",
					part: "$$r.PARTNUMBER",
					family: "$$r.FAMILY",
					level: "$$r.LEVEL",
					type: "$$r.TYPE",
					process: "$$r.PROCESS",
					displayId: "$$r.DISPLAY_ID",
					serverProcess: "$$r.SERVER_PROCESS",
					datetime: "$$r.DATETIME",
					identifier: "$$r.IDENTIFIER",
					station: "$$r.STATION"
				}
			} },
			pendingRecords: { $filter: {
				input: "$allDayRecords",
				as: "r",
				cond: { $and: [{ $gt: ["$$r.TIME_LOST", 0] }, { $let: {
					vars: {
						allocatedMinutes: { $cond: [
							{ $isArray: "$$r.TIME_LOST_COMMENT" },
							{ $reduce: {
								input: "$$r.TIME_LOST_COMMENT",
								initialValue: 0,
								in: { $add: ["$$value", { $convert: {
									input: "$$this.minutes",
									to: "int",
									onError: 0
								} }] }
							} },
							0
						] },
						commentType: { $type: "$$r.TIME_LOST_COMMENT" }
					},
					in: { $or: [
						{ $eq: ["$$commentType", "missing"] },
						{ $eq: ["$$commentType", "null"] },
						{ $and: [{ $eq: ["$$commentType", "string"] }, { $eq: [{ $trim: { input: "$$r.TIME_LOST_COMMENT" } }, ""] }] },
						{ $and: [{ $eq: ["$$commentType", "array"] }, { $lt: ["$$allocatedMinutes", "$$r.TIME_LOST"] }] }
					] }
				} }] }
			} }
		} },
		{ $addFields: {
			hasGaps: { $gt: [{ $size: "$pendingRecords" }, 0] },
			pendingCount: { $size: "$pendingRecords" }
		} },
		{ $project: { pendingRecords: 0 } }
	]).toArray();
	const isSpecialDay = isWeekendUTC(dateUTC) || await holidayPromise;
	const isLiveDay = dateUTC.getTime() === getOperationalDateUTC().getTime();
	const liveToken = isLiveDay ? liveHourToken(/* @__PURE__ */ new Date(), isSpecialDay) : "";
	const accepted = (await loadActiveRules(db)).filter((rule) => rule.VERDICT === "VALID").map((rule) => ruleKey(rule.PARTNUMBER, rule.PROCESS));
	const transitDocs = await db.collection("TRANSIT_FAILURES").find({
		OEEDATE: dateUTC,
		MACHINE: { $in: names }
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
	} }).toArray();
	const transitByMachine = /* @__PURE__ */ new Map();
	for (const row of transitDocs) {
		const machine = row.MACHINE || "";
		if (!transitByMachine.has(machine)) transitByMachine.set(machine, []);
		transitByMachine.get(machine).push(row);
	}
	return {
		processName,
		selectedDate,
		area: wantsFinish ? "FINISH" : "BUILD",
		isLiveDay,
		cutLabel: closedCutLabel(isLiveDay, isSpecialDay),
		machines: JSON.parse(JSON.stringify(machineStats)).map((row) => {
			const { intervals, ...rest } = row;
			const logs = (intervals || []).map((interval) => ({
				PRODUCED: interval.produced,
				RATE: interval.expected,
				DURATION: interval.duration,
				TIME_LOST: interval.timeLost,
				TIME_LOST_COMMENT: interval.comment,
				PARTNUMBER: interval.part,
				FAMILY: interval.family,
				LEVEL: interval.level,
				TYPE: interval.type,
				PROCESS: interval.process,
				DISPLAY_ID: interval.displayId,
				SERVER_PROCESS: interval.serverProcess,
				DATETIME: interval.datetime,
				IDENTIFIER: interval.identifier,
				STATION: interval.station,
				MACHINE: row.name
			}));
			const filled = reconstructDay({
				logs,
				transitFailures: transitByMachine.get(row.name) || [],
				selectedDate,
				isSpecialDay,
				processName,
				machineName: row.name,
				accepted,
				station: logs.find((log) => log.STATION)?.STATION || ""
			});
			const score = scoreIntervals(filled, {
				shift: "ALL",
				isLiveDay,
				liveToken,
				isSpecialDay,
				accepted
			});
			return {
				...rest,
				produced: score.produced,
				expected: score.expected,
				efficiency: score.efficiency,
				hasData: score.hasData,
				programmedMinutes: score.programmed,
				shifts: shiftsFor(filled, {
					isLiveDay,
					liveToken,
					isSpecialDay,
					accepted
				}),
				stations: [...new Set(row.stations || [])].filter(Boolean).sort()
			};
		}).sort((a, b) => {
			const typeA = a.name.split(" ")[0];
			const typeB = b.name.split(" ")[0];
			if (typeA === typeB) return extractNumber(a.name) - extractNumber(b.name);
			return typeA.localeCompare(typeB);
		})
	};
};
function shiftsFor(logs, cut) {
	return SHIFT_IDS.map((id) => {
		const score = scoreIntervals(logs, {
			...cut,
			shift: id
		});
		return {
			id,
			hasData: score.hasData,
			efficiency: score.hasData ? score.efficiency : 0
		};
	});
}
function extractNumber(str) {
	const match = str.match(/\d+/);
	return match ? parseInt(match[0], 10) : Infinity;
}

var _page_server = /*#__PURE__*/Object.freeze({
	__proto__: null,
	load: load
});

const index = 20;
let component_cache;
const component = async () => component_cache ??= (await import('./_page.svelte-btuEv91U.js')).default;
const server_id = "src/routes/review/[process]/+page.server.js";
const imports = ["_app/immutable/nodes/20.CYEvbXRj.js","_app/immutable/chunks/Bpptga7U.js","_app/immutable/chunks/DeHKAnn9.js","_app/immutable/chunks/BcmrTudh.js","_app/immutable/chunks/0_cbglFu.js","_app/immutable/chunks/3bfzTCuz.js","_app/immutable/chunks/Da2Mp9wr.js","_app/immutable/chunks/CdvU4-f1.js"];
const stylesheets = [];
const fonts = [];

export { component, fonts, imports, index, _page_server as server, server_id, stylesheets };
//# sourceMappingURL=20-Dn1R-Ihy.js.map
