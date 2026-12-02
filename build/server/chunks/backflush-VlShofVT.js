import { B as BUILD_STREAMS } from './plantAreas-DImca8Fn.js';

//#region src/lib/backflush.js
/** Server process that the dashboard calls by another name. */
var DASHBOARD_PROCESS = {
	XRAY: "XRAY",
	ICT: "ICT",
	AOI_PTH: "PTH",
	UNDERFILLAOI: "UNDERFILL"
};
/** Route step → ERP process, first match wins. Side 2 is ahead of side 1. */
var STEP_SERVERS = {
	"LASER ETCH": ["BOARD_LABEL"],
	SMT: ["SPI_S2", "SPI_S1"],
	UNDERFILL: ["UNDERFILLAOI"],
	PTH: ["AOI_PTH"],
	XRAY: ["XRAY"],
	ICT: ["ICT"],
	PROGRAMMING: ["PROGRAMMING", "MOL"],
	SINGULATION: ["SINGULATION"],
	"LGA CONTAINMENT": ["LGA_CONTAINMENT"],
	EDGEBOND: ["EDGEBONDAOI"],
	ROUTERMILLING: ["ROUTERMILLING"],
	"ANTENNA ATTACH": ["ANTENNAATTACH"],
	LEAKTEST: ["LEAKTEST"],
	CONFORMAL: ["SPRAYCOAT_L3", "SPRAYCOAT"],
	SCREWDRIVE: ["SCREWDRIVE", "CONT_LOADPCB"]
};
/** Copies the SMT real onto these processes when that row is missing. Same fan-out the conversion scrape uses for side 2. */
var STANDARD_FANOUT = [
	"XRAY",
	"ICT",
	"AOI_PTH"
];
function conversionIndex(rows) {
	const byServer = /* @__PURE__ */ new Map();
	for (const row of rows || []) {
		const server = String(row.SERVER_PARTNUMBER || "").trim();
		const process = String(row.SERVER_PROCESS || "").trim().toUpperCase();
		const real = String(row.REAL_PARTNUMBER || "").trim();
		if (!server || !process || !real) continue;
		if (!byServer.has(server)) byServer.set(server, {});
		byServer.get(server)[process] = real;
	}
	return byServer;
}
/**
* A module whose XRAY (or PTH, ICT, underfill) conversion points at a board
* still has older intervals stored under the module number. Those intervals
* consume the board. Identity conversions are skipped: the scrape already stored that number.
*/
function backflushConsumers(conversions) {
	const map = /* @__PURE__ */ new Map();
	for (const [server, procs] of conversionIndex(conversions)) for (const [serverProcess, dashboardProcess] of Object.entries(DASHBOARD_PROCESS)) {
		const real = procs[serverProcess];
		if (!real || real === server) continue;
		const key = `${real}|${dashboardProcess}`;
		if (!map.has(key)) map.set(key, []);
		const list = map.get(key);
		if (!list.includes(server)) list.push(server);
	}
	return map;
}
function stepReal(procs, process) {
	for (const serverProcess of STEP_SERVERS[process] || []) if (procs[serverProcess]) return {
		serverProcess,
		real: procs[serverProcess],
		mapped: true
	};
	return {
		serverProcess: (STEP_SERVERS[process] || [])[0] || "",
		real: "",
		mapped: false
	};
}
/**
* Module: every route step, from the last process back to laser.
* Board or raw board: only the steps behind the first process that already is this number.
*/
function buildBackflushChain(part, item, procs) {
	const number = String(part || "").trim();
	const type = item?.TYPE || "";
	const level = String(item?.LEVEL || "").trim().toUpperCase();
	const steps = (BUILD_STREAMS[type] || []).map((process) => {
		const found = stepReal(procs || {}, process);
		const real = found.real || number;
		return {
			process,
			serverProcess: found.serverProcess,
			real,
			same: real === number,
			mapped: found.mapped
		};
	});
	const boardLike = level === "BOARD" || level === "RAW BOARD";
	const starts = steps.findIndex((step) => step.mapped && step.real === number);
	const visible = boardLike ? starts === -1 ? [] : steps.slice(0, starts) : steps;
	return {
		scope: boardLike ? "board" : "module",
		steps: [...visible].reverse(),
		gaps: boardLike ? [] : missingFanout(number, procs || {}, type)
	};
}
/** Side 2 wins. A single-sided part uses side 1. The suggested real is the board that process should consume. */
function fanoutReal(part, procs) {
	const number = String(part || "").trim();
	if (procs.SPI_S2 && procs.SPI_S2 !== number) return {
		via: "SPI_S2",
		real: procs.SPI_S2
	};
	if (!procs.SPI_S2 && procs.SPI_S1 && procs.SPI_S1 !== number) return {
		via: "SPI_S1",
		real: procs.SPI_S1
	};
	return null;
}
function missingFanout(part, procs, type) {
	const source = fanoutReal(part, procs);
	if (!source) return [];
	const route = BUILD_STREAMS[type] || [];
	const onRoute = new Set(route.flatMap((step) => STEP_SERVERS[step] || []));
	return STANDARD_FANOUT.filter((process) => onRoute.has(process) && !procs[process]).map((process) => ({
		process,
		via: source.via,
		real: source.real
	}));
}

export { STANDARD_FANOUT as S, backflushConsumers as a, buildBackflushChain as b, fanoutReal as f, missingFanout as m };
//# sourceMappingURL=backflush-VlShofVT.js.map
