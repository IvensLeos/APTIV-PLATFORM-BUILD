import { b as buildTimeline, a as getShiftAtMinutes, p as parseClockMinutes } from './shifts-CgEJP68f.js';
import { a as formatToDBSlashDate, i as isIntervalInFuture, e as extractHourMinute, d as displayHourToken, l as liveHourToken } from './captureFormat-BUeebaGj.js';
import { a as isLevelReview, e as expectedLevel, n as normalizeLevel } from './pieceLevel-BiLKA34z.js';
import { n as netExpected, a as unplannedMinutes, p as programmedMinutes, b as codedFailureMinutes, u as uncodedMinutes, d as unplannedPieces } from './downtime-Cg8pRWxM.js';
import { a as familyMatchesFilter } from './familyGroups-CUlfrX2b.js';

//#region src/lib/reconstructIntervals.js
/**
* Arma el día de una máquina como lo ve el review.
* Si un bloque ya empezó y el ERP no trajo producción, la hora fantasma hereda
* el último número de parte y entra como tiempo sin producción.
*/
function reconstructDay({ logs = [], transitFailures = [], selectedDate = "", isSpecialDay = false, processName = "", machineName = "", accepted = [], station = "", now = /* @__PURE__ */ new Date() } = {}) {
	const reconstructed = [];
	const dBSlashDate = formatToDBSlashDate(selectedDate);
	const loggedIds = new Set(logs.map((row) => row.IDENTIFIER).filter(Boolean));
	const transitLogs = (transitFailures || []).filter((row) => row?.IDENTIFIER && !loggedIds.has(row.IDENTIFIER));
	const acceptedLevels = accepted instanceof Set ? accepted : new Set(accepted || []);
	const timeline = buildTimeline(!!isSpecialDay);
	let lastValidRunningJob = {
		PARTNUMBER: "-",
		FAMILY: "N/A",
		BASE_RATE: 0,
		LEVEL: "N/A",
		TYPE: "N/A",
		PROCESS: processName,
		SERVER_PROCESS: String(processName || "").toUpperCase(),
		STATION: station || ""
	};
	for (const slot of timeline) {
		if (isIntervalInFuture(dBSlashDate, slot.time, now)) continue;
		const matches = logs.filter((log) => extractHourMinute(log.DISPLAY_ID) === slot.time);
		const goods = matches.filter((row) => !isLevelReview(row, acceptedLevels));
		const reviews = matches.filter((row) => isLevelReview(row, acceptedLevels));
		const slotFailures = transitLogs.filter((row) => extractHourMinute(row.DISPLAY_ID) === slot.time);
		const slotStart = reconstructed.length;
		if (goods.length > 0) {
			if (goods.length > 1) goods.sort((a, b) => a.PARTNUMBER === lastValidRunningJob.PARTNUMBER ? -1 : b.PARTNUMBER === lastValidRunningJob.PARTNUMBER ? 1 : 0);
			let remainingMinutes = slot.duration;
			goods.forEach((row, idx) => {
				if (row.PARTNUMBER && row.PARTNUMBER !== "-") {
					const rowDuration = Number(row.DURATION) || slot.duration || 60;
					const normalizedHourlyRate = Math.round(Number(row.RATE) / rowDuration * 60);
					lastValidRunningJob = {
						PARTNUMBER: row.PARTNUMBER,
						FAMILY: row.FAMILY || "N/A",
						BASE_RATE: normalizedHourlyRate || Number(row.RATE) || 0,
						DURATION: rowDuration,
						LEVEL: row.LEVEL || "N/A",
						TYPE: row.TYPE || "N/A",
						PROCESS: row.PROCESS || processName,
						SERVER_PROCESS: row.SERVER_PROCESS || String(row.PROCESS || processName).toUpperCase(),
						STATION: row.STATION || lastValidRunningJob.STATION
					};
				}
				const finalDuration = row.DURATION !== void 0 && row.DURATION !== null ? Number(row.DURATION) : idx === goods.length - 1 ? Math.max(0, remainingMinutes) : Math.min(Math.floor(Number(row.PRODUCED) * 60 / (Number(row.RATE) || lastValidRunningJob.BASE_RATE || 1)) || 0, remainingMinutes);
				remainingMinutes -= finalDuration;
				const finalRate = row.RATE !== void 0 && row.RATE !== null ? Number(row.RATE) : Math.floor((Number(row.RATE) || lastValidRunningJob.BASE_RATE) / 60 * finalDuration) || 0;
				reconstructed.push({
					...row,
					RATE: finalRate,
					CALCULATED_SHIFT: slot.shift,
					DURATION: finalDuration,
					TIME_LOST: Number(row.TIME_LOST) !== void 0 ? Number(row.TIME_LOST) : 0,
					SERVER_SOURCE: row.SERVER_SOURCE || "MANUAL_ENTRY",
					SERVER_PROCESS: row.SERVER_PROCESS || (row.PROCESS || processName).toUpperCase(),
					IS_GHOST: false,
					IS_LOCKED: false,
					IS_LEVEL_REVIEW: false
				});
			});
		} else if (reviews.length === 0 || slotFailures.length > 0) {
			const timeWithSeconds = slot.time.replace(/\s/g, "").replace(/(AM|PM)/i, ":00$1");
			const [dBSlashMonth, dBSlashDay, dBSlashYear] = dBSlashDate.split("/");
			const formattedDatePart = `${dBSlashYear}${dBSlashMonth.padStart(2, "0")}${dBSlashDay.padStart(2, "0")}`;
			const isPM = timeWithSeconds.toUpperCase().includes("PM");
			const isAM = timeWithSeconds.toUpperCase().includes("AM");
			const [rawHour, rawMinute] = timeWithSeconds.replace(/[AM|PM|UTC\s]/gi, "").split(":");
			let hourNumber = parseInt(rawHour, 10);
			if (isPM && hourNumber < 12) hourNumber += 12;
			if (isAM && hourNumber === 12) hourNumber = 0;
			const formattedTimePart = `${String(hourNumber).padStart(2, "0")}${rawMinute.padStart(2, "0")}`;
			const IDENTIFIER = `MANUAL_ENTRY_${machineName}_${lastValidRunningJob.PARTNUMBER}_${formattedDatePart}_${formattedTimePart}`;
			reconstructed.push({
				_id: null,
				IDENTIFIER,
				DISPLAY_ID: `${dBSlashDate} ${timeWithSeconds} UTC`,
				MACHINE: machineName,
				PARTNUMBER: lastValidRunningJob.PARTNUMBER,
				FAMILY: lastValidRunningJob.FAMILY,
				LEVEL: lastValidRunningJob.LEVEL,
				TYPE: lastValidRunningJob.TYPE,
				PROCESS: lastValidRunningJob.PROCESS || processName,
				STATION: lastValidRunningJob.STATION,
				RATE: Math.round(lastValidRunningJob.BASE_RATE / 60 * slot.duration),
				PRODUCED: 0,
				DURATION: slot.duration,
				TIME_LOST: slot.duration,
				CALCULATED_SHIFT: slot.shift,
				TIME_LOST_COMMENT: "",
				COMMENTS: "",
				REQUIRES_PART: lastValidRunningJob.PARTNUMBER === "-",
				SERVER_SOURCE: "MANUAL_ENTRY",
				SERVER_PROCESS: lastValidRunningJob.SERVER_PROCESS || String(processName || "").toUpperCase(),
				IS_GHOST: true,
				IS_LOCKED: false,
				IS_LEVEL_REVIEW: false
			});
		}
		const host = reconstructed[slotStart];
		if (slotFailures.length && host && !host.IS_LEVEL_REVIEW) {
			const failQty = slotFailures.reduce((sum, row) => sum + (Number(row.PRODUCED) || 0), 0);
			host.FAIL_QTY = failQty;
			if (!goods.length) {
				host.PRODUCED = 0;
				const duration = Number(host.DURATION) || slot.duration;
				const rate = Number(host.RATE) || 0;
				const hourly = duration > 0 ? rate / duration * 60 : 0;
				host.DURATION = duration;
				if (hourly > 0) host.TIME_LOST = failQty < rate ? Math.max(0, Math.round(duration - failQty * 60 / hourly)) : 0;
			} else {
				const used = reconstructed.slice(slotStart).reduce((sum, row) => sum + (Number(row.DURATION) || 0), 0);
				const missing = Math.max(0, slot.duration - used);
				const baseDuration = Number(host.DURATION) || 0;
				const baseRate = Number(host.RATE) || 0;
				const hourly = baseDuration > 0 ? baseRate / baseDuration * 60 : 0;
				if (missing > 0 && hourly > 0) {
					host.DURATION = baseDuration + missing;
					host.RATE = Math.round(hourly / 60 * host.DURATION);
				}
				const duration = Number(host.DURATION) || 0;
				const rate = Number(host.RATE) || 0;
				const hour = duration > 0 ? rate / duration * 60 : hourly;
				if (hour > 0) {
					const output = (Number(host.PRODUCED) || 0) + failQty;
					host.TIME_LOST = output < rate ? Math.max(0, Math.round(duration - output * 60 / hour)) : 0;
				}
			}
		}
		for (const row of reviews) reconstructed.push({
			...row,
			RATE: Number(row.RATE) || 0,
			CALCULATED_SHIFT: slot.shift,
			DURATION: row.DURATION != null ? Number(row.DURATION) : 0,
			TIME_LOST: Number(row.TIME_LOST) || 0,
			PRODUCED: Number(row.PRODUCED) || 0,
			SERVER_SOURCE: row.SERVER_SOURCE || "MANUAL_ENTRY",
			SERVER_PROCESS: row.SERVER_PROCESS || (row.PROCESS || processName).toUpperCase(),
			IS_GHOST: false,
			IS_LOCKED: true,
			IS_LEVEL_REVIEW: true,
			REVIEW_LEVEL: normalizeLevel(row.LEVEL).toLowerCase(),
			REVIEW_EXPECTED: expectedLevel(row.TYPE, row.PROCESS).toLowerCase()
		});
	}
	return reconstructed;
}
//#endregion
//#region src/lib/stationCut.js
/** Turno del intervalo. DATETIME guarda la hora de planta en campos UTC. */
function intervalShift(row, isSpecialDay) {
	const date = row?.DATETIME ? new Date(row.DATETIME) : null;
	if (date && !Number.isNaN(date.getTime())) return getShiftAtMinutes(date.getUTCHours() * 60 + date.getUTCMinutes(), !!isSpecialDay);
	const minutes = parseClockMinutes(displayHourToken(row?.DISPLAY_ID));
	if (minutes == null) return "T08";
	return getShiftAtMinutes(minutes, !!isSpecialDay);
}
/**
* Intervalo que entra al porcentaje.
* La hora fantasma cuenta: es un bloque ya cerrado sin producción.
* La revisión de nivel y el bloque que todavía corre quedan fuera.
*/
function rowInCut(row, options = {}) {
	if (!row) return false;
	if (!row.IS_GHOST && isLevelReview(row, options.accepted || [])) return false;
	if (options.shift && options.shift !== "ALL" && intervalShift(row, options.isSpecialDay) !== options.shift) return false;
	if (options.type && String(row.TYPE || "").toUpperCase() !== String(options.type).toUpperCase()) return false;
	if (options.family && options.family !== "ALL") {
		if (options.groupFamily) {
			if (!familyMatchesFilter(row.FAMILY, options.family, row.TYPE, row.SERVER_PROCESS)) return false;
		} else if (String(row.FAMILY || "").toUpperCase() !== String(options.family).toUpperCase()) return false;
	}
	if (options.isLiveDay && options.liveToken && displayHourToken(row?.DISPLAY_ID) === options.liveToken) return false;
	return true;
}
/** Producido / esperado de los intervalos cerrados del corte. El mismo número en dashboard y review. */
function scoreIntervals(rows, options = {}) {
	let produced = 0;
	let expected = 0;
	let unplanned = 0;
	let programmed = 0;
	let coded = 0;
	let uncoded = 0;
	let lostPieces = 0;
	let runTime = 0;
	let count = 0;
	for (const row of rows || []) {
		if (!rowInCut(row, options)) continue;
		produced += Number(row.PRODUCED) || 0;
		expected += netExpected(row);
		unplanned += unplannedMinutes(row);
		programmed += programmedMinutes(row);
		coded += codedFailureMinutes(row);
		uncoded += uncodedMinutes(row);
		lostPieces += unplannedPieces(row);
		runTime += Number(row.DURATION) || 0;
		count += 1;
	}
	const availableTime = Math.max(0, runTime - programmed);
	const operatingTime = Math.max(0, availableTime - unplanned);
	return {
		produced,
		expected,
		efficiency: expected > 0 ? Math.round(produced / expected * 100) : null,
		hasData: expected > 0,
		count,
		unplanned,
		programmed,
		coded,
		uncoded,
		lostPieces: Math.round(lostPieces),
		runTime,
		availability: availableTime > 0 ? Math.round(operatingTime / availableTime * 100) : 100
	};
}
/** Texto del corte: el último bloque cuyo reloj ya terminó. */
function closedCutLabel(isLiveDay, isSpecialDay, now = /* @__PURE__ */ new Date()) {
	if (!isLiveDay) return "Full day";
	const token = liveHourToken(now, !!isSpecialDay);
	const timeline = buildTimeline(!!isSpecialDay);
	const index = timeline.findIndex((block) => block.time === token);
	if (index <= 0) return "No closed interval yet";
	return `Through ${timeline[index - 1].time}`;
}

export { rowInCut as a, closedCutLabel as c, reconstructDay as r, scoreIntervals as s };
//# sourceMappingURL=stationCut-4RncVr4i.js.map
