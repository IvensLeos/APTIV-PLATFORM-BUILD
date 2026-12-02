import { b as private_env } from './shared-server-9-2j12mp.js';
import { f as formatTime12, t as toMinutes, a as getShiftAtMinutes, b as buildTimeline, i as isWeekendDay, P as PLANT_TZ, S as SHIFT_SCHEDULES, O as OP_DAY_CUTOFF_MINUTES } from './shifts-BYGd7DZC.js';
import { a as plantNowAsUtc, d as getOperationalDayFor, c as getPlantParts, s as shiftDays, e as toIsoDate, f as getShiftWindow, h as getOperationalDay } from './plantTime-C7qAh_cg.js';
import { l as logLine } from './log-Dpp269sc.js';
import { c as connectDB } from './db-BvaPBFyI.js';
import { i as isHoliday } from './holidays-CLGlgZFg.js';
import { l as loadActiveRules, a as ruleMap, d as divertMatching, r as ruleKey } from './transitFailures-Bq6fo8PD.js';
import * as cheerio from 'cheerio';
import cheerioTableparser from 'cheerio-tableparser';
import 'node:fs/promises';
import 'node:path';
import cron from 'node-cron';

//#region src/lib/scraper.js
var parseMRPTable = (html) => {
	const cleanedHtml = html.replace(/&nbsp;/g, "").replace(/&nbsp/g, "");
	const $ = cheerio.load(cleanedHtml);
	cheerioTableparser($);
	const tableData = $("table").eq(1).parsetable(false, true, true);
	const registros = [];
	if (!tableData || tableData.length < 9) {
		console.error(logLine("scraper", "tabla MANTIS rechazada", {
			table: 2,
			columns: tableData?.length ?? 0,
			required: 9,
			report: "X_MANTIS"
		}));
		return registros;
	}
	let lastProcess = "", lastTimeRange = "", lastStation = "", lastFamily = "", lastPart = "";
	const totalFilas = tableData[0].length;
	for (let i = 2; i < totalFilas; i++) {
		const currentProcess = tableData[0]?.[i]?.trim() || "";
		const currentTimeRange = tableData[1]?.[i]?.trim() || "";
		const currentStation = tableData[2]?.[i]?.trim() || "";
		const currentFamily = tableData[3]?.[i]?.trim() || "";
		const currentPart = tableData[4]?.[i]?.trim() || "";
		const currentPass = tableData[5]?.[i]?.trim() || "0";
		const currentFail = tableData[6]?.[i]?.trim() || "0";
		const currentTotal = tableData[7]?.[i]?.trim() || "0";
		const currentYield = tableData[8]?.[i]?.trim() || "0.00";
		if (!currentProcess && !currentTimeRange && !currentStation && !currentFamily && !currentPart) continue;
		lastProcess = currentProcess !== "" ? currentProcess : lastProcess;
		lastTimeRange = currentTimeRange !== "" ? currentTimeRange : lastTimeRange;
		lastStation = currentStation !== "" ? currentStation : lastStation;
		lastFamily = currentFamily !== "" ? currentFamily : lastFamily;
		lastPart = currentPart !== "" ? currentPart : lastPart;
		const partName = String(lastPart || "").trim().toUpperCase();
		const totalPieces = parseInt(String(currentTotal).replace(/,/g, ""), 10) || 0;
		if ((partName === "-NONE-" || partName === "NONE") && totalPieces <= 0) continue;
		registros.push({
			process: lastProcess || null,
			timeRange: lastTimeRange,
			station: lastStation || null,
			productFamily: lastFamily || null,
			partNumber: lastPart || null,
			pass: parseInt(currentPass.replace(/,/g, ""), 10) || 0,
			fail: parseInt(currentFail.replace(/,/g, ""), 10) || 0,
			total: parseInt(currentTotal.replace(/,/g, ""), 10) || 0,
			yield: parseFloat(currentYield) || 0
		});
	}
	return registros;
};
//#endregion
//#region src/lib/server/cron.js
var SERVERS = [
	{
		name: "REMAN61A",
		devPath: "/reman61a_1.html",
		prodHost: "https://reman61a.aptiv.com",
		optionsKey: "-fpyield_fix"
	},
	{
		name: "REMAN65",
		devPath: "/reman65_1.html",
		prodHost: "https://reman65.aptiv.com",
		optionsKey: "-fpyield2"
	},
	{
		name: "REDBC001",
		devPath: "/redbc001_1.html",
		prodHost: "https://redbc001.aptiv.com",
		optionsKey: "-fpyield2"
	}
];
var DEFAULT_PROCESSES = [
	"BOARD_LABEL",
	"SPI_S1",
	"SPI_S2",
	"UNDERFILLAOI",
	"AOI_PTH",
	"XRAY",
	"ICT",
	"PROGRAMMING",
	"MOL",
	"SINGULATION",
	"LGA_CONTAINMENT",
	"EDGEBONDAOI",
	"ROUTERMILLING",
	"ANTENNAATTACH",
	"LEAKTEST",
	"SPRAYCOAT",
	"SPRAYCOAT_L3",
	"CONT_LOADPCB",
	"SCREWDRIVE"
];
var PROCESS_ALIASES = {
	"BOARD_LABEL": ["LASER ETCH", "BOARD_LABEL"],
	"SPI_S1": ["SMT", "SPI_S1"],
	"SPI_S2": ["SMT", "SPI_S2"],
	"UNDERFILLAOI": ["UNDERFILL", "UNDERFILLAOI"],
	"AOI_PTH": ["PTH", "AOI_PTH"],
	"XRAY": ["XRAY"],
	"ICT": ["ICT"],
	"PROGRAMMING": ["PROGRAMMING"],
	"MOL": ["PROGRAMMING", "MOL"],
	"SINGULATION": ["SINGULATION"],
	"LGA_CONTAINMENT": ["LGA CONTAINMENT", "LGA_CONTAINMENT"],
	"EDGEBONDAOI": ["EDGEBOND", "EDGEBONDAOI"],
	"ROUTERMILLING": ["ROUTERMILLING"],
	"ANTENNAATTACH": ["ANTENNA ATTACH", "ANTENNAATTACH"],
	"LEAKTEST": ["LEAKTEST"],
	"SPRAYCOAT": ["CONFORMAL", "SPRAYCOAT"],
	"SPRAYCOAT_L3": ["CONFORMAL", "SPRAYCOAT_L3"],
	"CONT_LOADPCB": ["SCREWDRIVE", "CONT_LOADPCB"],
	"SCREWDRIVE": ["SCREWDRIVE"]
};
var ACTIVE_SERVERS = SERVERS;
/** Procesos ERP que acepta el scrape manual. El id es el que viaja en `processSList`. */
var SCRAPE_PROCESSES = DEFAULT_PROCESSES;
/**
* Motivos por los que el planificador dispara un scrape. Se pasan explícitamente a
* runScraper/getShiftConfig en lugar de deducirlos del minuto exacto de ejecución.
* - INTERVAL: monitoreo continuo; el turno se deduce de la hora actual.
* - CIERRE:   cierre de turno; el turno viene fijado por el trigger y `schedule`
*             indica a qué tipo de día aplica ('NORMAL' | 'SPECIAL' | 'ANY').
*/
var TRIGGERS = Object.freeze({
	INTERVAL: { type: "INTERVAL" },
	CIERRE_T09_NORMAL: {
		type: "CIERRE",
		shift: "T09",
		schedule: "NORMAL"
	},
	CIERRE_T25_NORMAL: {
		type: "CIERRE",
		shift: "T25",
		schedule: "NORMAL"
	},
	CIERRE_T09_SPECIAL: {
		type: "CIERRE",
		shift: "T09",
		schedule: "SPECIAL"
	},
	CIERRE_T25_SPECIAL: {
		type: "CIERRE",
		shift: "T25",
		schedule: "SPECIAL"
	},
	CIERRE_T08: {
		type: "CIERRE",
		shift: "T08",
		schedule: "ANY"
	}
});
var scrapeChain = Promise.resolve();
var activeScrapes = 0;
var isScrapeRunning = () => activeScrapes > 0;
/**
* Procesa la extracción unificada de todos los servidores en un único pool Cross-Server
* para evitar duplicidades de tiempo cuando una estación reporta a múltiples hosts.
* Serializada: si hay otra ejecución en curso, espera a que termine.
*/
function processGlobalScrape(config = null, processFilter = "ALL") {
	const run = scrapeChain.then(async () => {
		activeScrapes++;
		try {
			return await executeGlobalScrape(config, processFilter);
		} finally {
			activeScrapes--;
		}
	});
	scrapeChain = run.catch(() => {});
	return run;
}
async function executeGlobalScrape(config, processFilter) {
	const db = await connectDB();
	const scraperConfig = config || await getShiftConfig(db);
	private_env.FORCE_PROD || process.env.FORCE_PROD;
	const hostErrors = {};
	const htmlContents = await Promise.all(SERVERS.map(async (server) => {
		try {
			{
				let processParam = processFilter === "ALL" ? DEFAULT_PROCESSES.map((p) => p.replace(/\s+/g, "")).join(",") : processFilter.replace(/\s+/g, "");
				const reportUrl = `${server.prodHost}/std_public/wipreports?report=X_MANTIS&options=${server.optionsKey}+hourly+station+productfamily+partnumber+-disallow+station+DLNPROFINLTVIUF+ADOMO_SCAN_01+DLNTSTSMTICT16+DLNTSTFINVOLMOL+GUMP_QUALITY+SPRAYCOAT_GUMP+CALIDAD+WEB+DLNPROFINLKTMRR+DLNPROFINRTR08+DLNPROFINRTR_07+DLNTSTSMTICT17+DLNTSTSMTICT18+DLNTSTSMTICTIL1+DLNTSTSMTICTIL2+DLNTSTSMTICTIL3+DLNTSTSMTICTIL4+DLNTSTSMTICTIL5+DLNTSTSMTICTIL7+DLNTSTSMTICTIL9+DLNTSTSMTICTL10+DLNTSTSMTICTL12+DLNTSTSMTICTL13+DLNTSTSMTICTL15+ECU_ICT_01+INLINE_ICT_01+DLNPROFINRTR_06+GM_DMS_ICT01+GMDMSMOL01+DLNPROFINRTR_05+DLNTSTSMTICT14+DLNTSTSMTICTIL11+DLNTSTSMTICTVIUF&processSList=${processParam}&from=${scraperConfig.fromDate}%20${scraperConfig.fromTime}&to=${scraperConfig.toDate}%20${scraperConfig.toTime}&maxevents=5000000&mode=1`;
				const res = await fetch(reportUrl);
				if (!res.ok) throw new Error(`HTTP ${res.status}`);
				return {
					server,
					html: await res.text()
				};
			}
		} catch (err) {
			console.error(logLine("scraper", "host sin respuesta", {
				server: server.name,
				mode: "PROD",
				report: "X_MANTIS",
				window: `${scraperConfig.fromDate} ${scraperConfig.fromTime} -> ${scraperConfig.toDate} ${scraperConfig.toTime}`
			}), err);
			hostErrors[server.name] = err.message;
			return {
				server,
				html: null
			};
		}
	}));
	const [stationsList, itemsList, ratesList, conversionsList, failureRules] = await Promise.all([
		db.collection("STATIONS").find({}).toArray(),
		db.collection("ITEMS").find({}).toArray(),
		db.collection("RATES").find({}).toArray(),
		db.collection("PART_CONVERSIONS").find({}).toArray(),
		loadActiveRules(db)
	]);
	const failureOnly = failureRules.filter((rule) => rule.VERDICT !== "VALID");
	const failureRuleMap = ruleMap(failureOnly);
	await divertMatching(db, failureOnly);
	const stationsMap = Object.fromEntries(stationsList.map((s) => [s.STATION, s]));
	const itemsMap = Object.fromEntries(itemsList.map((i) => [i.PARTNUMBER, i]));
	const ratesMap = Object.fromEntries(ratesList.map((r) => [`${r.PARTNUMBER}_${r.MACHINE}`, r.RATE]));
	const convMap = Object.fromEntries(conversionsList.map((c) => [`${c.SERVER_PARTNUMBER}|${c.SERVER_PROCESS}`, c.REAL_PARTNUMBER]));
	const consolidatedMap = /* @__PURE__ */ new Map();
	htmlContents.forEach(({ server, html }) => {
		if (!html) return;
		const rawData = parseMRPTable(html);
		if (!rawData) return;
		rawData.forEach((item) => {
			if (!item.timeRange || !item.station) return;
			const serverProcess = item.process || "UNKNOWN";
			const realPN = convMap[`${item.partNumber}|${serverProcess}`] || item.partNumber;
			const machineTarget = ((stationsMap[item.station.trim()] || {}).MACHINE || item.station).trim();
			const fusionKey = `${item.timeRange.trim()}_${machineTarget}_${realPN.trim()}`;
			if (consolidatedMap.has(fusionKey)) {
				const existing = consolidatedMap.get(fusionKey);
				existing.total = (Number(existing.total) || 0) + (Number(item.total) || 0);
				existing.pass = (Number(existing.pass) || 0) + (Number(item.pass) || 0);
				existing.fail = (Number(existing.fail) || 0) + (Number(item.fail) || 0);
				existing.yield = existing.pass + existing.fail > 0 ? Number((existing.pass / (existing.pass + existing.fail) * 100).toFixed(2)) : 0;
				if (existing.stationsScraped && !existing.stationsScraped.includes(item.station)) existing.stationsScraped.push(item.station);
			} else consolidatedMap.set(fusionKey, {
				...item,
				partNumber: realPN.trim(),
				serverSource: server.name,
				machineTarget,
				stationsScraped: [item.station]
			});
		});
	});
	const groups = {};
	consolidatedMap.forEach((item) => {
		const groupKey = `${item.timeRange}_${item.machineTarget}`;
		if (!groups[groupKey]) groups[groupKey] = [];
		groups[groupKey].push(item);
	});
	const wipeManualFilters = [];
	const operations = [];
	const failureOps = [];
	const failureIds = [];
	const localServerTime = plantNowAsUtc();
	for (const key in groups) {
		const itemsInGroup = groups[key].sort((a, b) => (Number(b.total) || 0) - (Number(a.total) || 0));
		if (itemsInGroup.length === 0) continue;
		const firstItem = itemsInGroup[0];
		const stationInfo = stationsMap[firstItem.station] || {};
		const dbProcessRaw = (stationInfo.PROCESS || "UNKNOWN").trim().toUpperCase();
		const filterTarget = processFilter.trim().toUpperCase();
		const allowedProcesses = PROCESS_ALIASES[filterTarget] || [filterTarget];
		const isMatch = dbProcessRaw === filterTarget || allowedProcesses.some((alias) => alias.replace(/\s+/g, "").toUpperCase() === dbProcessRaw.replace(/\s+/g, "").toUpperCase());
		if (processFilter !== "ALL" && !isMatch) continue;
		const match = firstItem.timeRange?.match(/^(\d{2})\/(\d{2})\/(\d{2,4})\s*(\d{2}):(\d{2}):(\d{2})/);
		if (!match) continue;
		const [, m_log, d_log, y_log, hh_str, mm_str, ss_str] = match;
		const hh = parseInt(hh_str, 10) || 0;
		const mm = parseInt(mm_str, 10) || 0;
		const yearFull = y_log.length === 2 ? `20${y_log}` : y_log;
		const isoMonth = m_log.padStart(2, "0");
		const isoDay = d_log.padStart(2, "0");
		const dateTimeFixed = /* @__PURE__ */ new Date(`${yearFull}-${isoMonth}-${isoDay}T${hh_str}:${mm_str}:${ss_str}.000Z`);
		const { year: opYear, month: opMonth, day: opDay } = getOperationalDayFor({
			year: parseInt(yearFull, 10),
			month: parseInt(m_log, 10),
			day: parseInt(d_log, 10),
			hour: hh,
			minute: mm
		});
		const oeeDateFixed = new Date(Date.UTC(opYear, opMonth - 1, opDay));
		const ampm = hh >= 12 ? "PM" : "AM";
		const hh12 = (hh % 12 || 12).toString().padStart(2, "0");
		const displayId = `${parseInt(m_log, 10)}/${parseInt(d_log, 10)}/${yearFull} ${hh12}:${mm_str}:${ss_str}${ampm} UTC`;
		const cleanTimeToken = formatTime12(hh * 60 + mm);
		const configSlot = Array.isArray(scraperConfig.timelineTemplate) ? scraperConfig.timelineTemplate.find((t) => t.time === cleanTimeToken) : null;
		if (!configSlot) continue;
		const totalBlockDuration = Number(configSlot.duration) || 0;
		let hasAddedWipeFilterForMachine = false;
		const stationProcess = (stationInfo.PROCESS || "UNKNOWN").trim().toUpperCase();
		const isPlaceholderPart = (part) => {
			const name = String(part || "").trim().toUpperCase();
			return name === "-NONE-" || name === "NONE";
		};
		const classified = itemsInGroup.map((item) => ({
			item,
			rule: failureRuleMap.get(ruleKey(item.partNumber, stationProcess)) || null
		}));
		const placeholders = classified.filter((row) => isPlaceholderPart(row.item.partNumber));
		const real = classified.filter((row) => !isPlaceholderPart(row.item.partNumber));
		const timed = real.some((row) => !row.rule) ? real.filter((row) => !row.rule) : real;
		let remainingMinutes = totalBlockDuration;
		const emitRow = (item, rule, finalDuration, finalRate, timeLost) => {
			const processName = stationProcess;
			const serverProcess = item.process || "UNKNOWN";
			const realPN = item.partNumber;
			const iInfo = itemsMap[realPN] || {};
			const machine = item.machineTarget;
			const prodCount = Number(item.total) || 0;
			const cleanOpDate = `${opYear}${String(opMonth).padStart(2, "0")}${String(opDay).padStart(2, "0")}`;
			const cleanTime = `${hh_str}${mm_str}`;
			const machineKey = machine.replace(/\s+/g, "");
			const uniqueIdentifier = `${item.serverSource}_${machineKey}_${realPN}_${cleanOpDate}_${cleanTime}`.toUpperCase();
			if (!hasAddedWipeFilterForMachine && item.serverSource !== "MANUAL_ENTRY") {
				wipeManualFilters.push({
					SERVER_SOURCE: "MANUAL_ENTRY",
					DATETIME: dateTimeFixed,
					MACHINE: machine
				});
				hasAddedWipeFilterForMachine = true;
			}
			const transformed = {
				IDENTIFIER: uniqueIdentifier,
				DATETIME: dateTimeFixed,
				DISPLAY_ID: displayId,
				DURATION: Number(finalDuration) || 0,
				TIME_LOST: Math.max(0, timeLost) || 0,
				FAMILY: iInfo.FAMILY || "UNKNOWN",
				TYPE: iInfo.TYPE || "UNKNOWN",
				LEVEL: iInfo.LEVEL || "UNKNOWN",
				MACHINE: machine,
				OEEDATE: oeeDateFixed,
				PARTNUMBER: realPN,
				PROCESS: processName,
				SERVER_PROCESS: serverProcess,
				...stationInfo.AREA === "FINISH" ? { AREA: "FINISH" } : {},
				PRODUCED: prodCount,
				RATE: Number(finalRate) || 0,
				STATION: item.stationsScraped.join(", "),
				UPDATED_AT: localServerTime,
				SERVER_SOURCE: item.serverSource,
				QUALITY: {
					pass: Number(item.pass) || 0,
					fail: Number(item.fail) || 0,
					yield: Number(item.yield) || 0
				}
			};
			const write = { updateOne: {
				filter: { IDENTIFIER: uniqueIdentifier },
				update: { $set: rule ? {
					...transformed,
					RULE_ERROR: rule.ERROR || "",
					MOVED_AT: localServerTime
				} : transformed },
				upsert: true
			} };
			if (rule) {
				failureOps.push(write);
				failureIds.push(uniqueIdentifier);
			} else operations.push(write);
		};
		timed.forEach((row, index) => {
			const item = row.item;
			const prodCount = Number(item.total) || 0;
			const baseRate = Number(ratesMap[`${item.partNumber}_${item.machineTarget}`]) || 1;
			const finalDuration = index === timed.length - 1 ? Math.max(0, remainingMinutes) : Math.min(Math.floor(prodCount * 60 / baseRate) || 0, remainingMinutes);
			remainingMinutes -= finalDuration;
			const finalRate = Math.floor(baseRate / 60 * finalDuration) || 0;
			const timeLost = prodCount < finalRate ? Math.round(finalDuration - prodCount * 60 / baseRate) : 0;
			emitRow(item, row.rule, finalDuration, finalRate, timeLost);
		});
		for (const row of real) {
			if (!row.rule || timed.includes(row)) continue;
			emitRow(row.item, row.rule, 0, 0, 0);
		}
		for (const row of placeholders) {
			const failPieces = Number(row.item.fail) || Number(row.item.total) || 0;
			if (failPieces <= 0) continue;
			emitRow({
				...row.item,
				total: failPieces,
				pass: 0
			}, { ERROR: "PIEZA SIN NUMERO DE PARTE, SE TOMA COMO FALLA" }, 0, 0, 0);
		}
	}
	if (failureOps.length) {
		await db.collection("TRANSIT_FAILURES").bulkWrite(failureOps, { ordered: false });
		await db.collection("OEES").deleteMany({ IDENTIFIER: { $in: failureIds } });
		console.log(logLine("scraper", "fallas en transito", {
			intervals: failureOps.length,
			collection: "TRANSIT_FAILURES",
			removedFrom: "OEES"
		}));
	}
	if (wipeManualFilters.length > 0) try {
		const wipeResult = await db.collection("OEES").deleteMany({ $or: wipeManualFilters });
		if (wipeResult.deletedCount > 0) console.log(logLine("scraper", "manuales eliminados", {
			collection: "OEES",
			serverSource: "MANUAL_ENTRY",
			deleted: wipeResult.deletedCount
		}));
	} catch (wipeErr) {
		console.error(logLine("scraper", "limpieza manual fallida", {
			collection: "OEES",
			serverSource: "MANUAL_ENTRY"
		}), wipeErr);
	}
	if (operations.length === 0) return {
		success: true,
		count: 0,
		upserted: 0,
		modified: 0,
		perServerCounts: {},
		hostErrors
	};
	const perServerCounts = {};
	operations.forEach((op) => {
		const src = op.updateOne.update.$set.SERVER_SOURCE;
		if (!perServerCounts[src]) perServerCounts[src] = {
			upserted: 0,
			modified: 0,
			total: 0
		};
		perServerCounts[src].total += 1;
	});
	try {
		const result = await db.collection("OEES").bulkWrite(operations, { ordered: false });
		return {
			success: true,
			count: operations.length,
			upserted: result.upsertedCount,
			modified: result.modifiedCount,
			perServerCounts,
			hostErrors
		};
	} catch (error) {
		const bulkResult = error.result || {};
		return {
			success: true,
			count: operations.length,
			upserted: bulkResult.nUpserted || 0,
			modified: bulkResult.nModified || 0,
			perServerCounts,
			hostErrors
		};
	}
}
/**
* Configuración de la ventana de scraping (rango from/to que se envía al ERP) para un turno.
*
* - Con trigger INTERVAL el turno se deduce de la hora actual de la planta.
* - Con trigger CIERRE el turno viene fijado por el planificador; así el cierre de las 16:11
*   sigue evaluando T09 aunque la ejecución se retrase unos segundos o minutos.
*
* @param {import('mongodb').Db | null} db
* @param {{type:string, shift?:string, schedule?:string}} [trigger]
* @param {Date} [now]
*/
async function getShiftConfig(db, trigger = TRIGGERS.INTERVAL, now = /* @__PURE__ */ new Date()) {
	const plant = getPlantParts(now);
	const opDay = getOperationalDayFor(plant);
	const isCierre = trigger.type === "CIERRE";
	const scheduleDay = isCierre && trigger.shift === "T08" && plant.totalMinutes >= toMinutes("06:40") ? shiftDays(opDay, -1) : opDay;
	let isSpecialDay = isWeekendDay(scheduleDay.weekday);
	if (!isSpecialDay && db) isSpecialDay = await isHoliday(db, toIsoDate(scheduleDay));
	const shiftId = isCierre ? trigger.shift : getShiftAtMinutes(plant.totalMinutes, isSpecialDay);
	return {
		...getShiftWindow(plant, shiftId, isSpecialDay),
		shiftName: isCierre ? `${shiftId}_CIERRE` : shiftId,
		isSpecialDay,
		timelineTemplate: buildTimeline(isSpecialDay)
	};
}
/**
* Inicio del día operativo en curso, en el mismo convenio que `SCRAPE_LOGS.timestamp`:
* la hora de pared de la planta guardada en campos UTC. El corte es las 06:40.
* @param {Date} [now]
*/
function operationalDayStartAsUtc(now = /* @__PURE__ */ new Date()) {
	const opDay = getOperationalDay(now);
	return new Date(Date.UTC(opDay.year, opDay.month - 1, opDay.day, Math.floor(OP_DAY_CUTOFF_MINUTES / 60), OP_DAY_CUTOFF_MINUTES % 60));
}
/**
* Al cerrar T08 el día operativo anterior ya terminó. Los muestreos de cada 15 minutos
* solo se consultan durante el día; lo que determina si un servidor falló es el cierre.
* Se borran esos muestreos anteriores al corte de las 06:40 y se conservan los `*_CIERRE`
* y los scrapes manuales. Un cierre que termina tarde no toca los muestreos del día nuevo.
* @param {import('mongodb').Db} db
* @param {Date} [now] Instante real. No usar `plantNowAsUtc()`: esa fecha ya trae la hora de planta en campos UTC.
* @returns {Promise<number>} documentos eliminados
*/
async function pruneIntervalScrapeLogs(db, now = /* @__PURE__ */ new Date()) {
	const cutoff = operationalDayStartAsUtc(now);
	try {
		const result = await db.collection("SCRAPE_LOGS").deleteMany({
			timestamp: { $lt: cutoff },
			origin: { $ne: "MANUAL" },
			shift: { $not: { $regex: "_(CIERRE|MANUAL)$" } }
		});
		console.log(logLine("cron", "scrapelogs depurados", {
			collection: "SCRAPE_LOGS",
			deleted: result.deletedCount || 0,
			before: cutoff.toISOString(),
			kept: "CIERRE,MANUAL"
		}));
		return result.deletedCount || 0;
	} catch (error) {
		console.error(logLine("cron", "scrapelogs depuracion fallida", {
			collection: "SCRAPE_LOGS",
			before: cutoff.toISOString()
		}), error);
		return 0;
	}
}
/**
* Orquestador Unificado de Raspado de Datos
* @param {{type:string, shift?:string, schedule?:string}} trigger - Motivo del disparo (ver TRIGGERS)
*/
async function runScraper(trigger = TRIGGERS.INTERVAL) {
	const triggerName = Object.keys(TRIGGERS).find((k) => TRIGGERS[k] === trigger) || trigger.type;
	if (isScrapeRunning()) {
		console.log(logLine("cron", "omitido", {
			trigger: triggerName,
			reason: "scrape-en-curso"
		}));
		return;
	}
	const db = await connectDB();
	const config = await getShiftConfig(db, trigger);
	if (trigger.type === "CIERRE" && trigger.schedule !== "ANY") {
		const expectsSpecialDay = trigger.schedule === "SPECIAL";
		if (config.isSpecialDay !== expectsSpecialDay) {
			console.log(logLine("cron", "cierre omitido", {
				trigger: triggerName,
				shift: config.shiftName,
				day: config.isSpecialDay ? "special" : "weekday",
				schedule: trigger.schedule
			}));
			return;
		}
	}
	const isForcedProd = (private_env.FORCE_PROD || process.env.FORCE_PROD) === "true";
	console.log(logLine("cron", "inicio", {
		origin: "CRON",
		mode: "PROD",
		forced: isForcedProd,
		trigger: triggerName,
		shift: config.shiftName,
		special: config.isSpecialDay,
		window: `${config.fromDate} ${config.fromTime} -> ${config.toDate} ${config.toTime}`,
		servers: SERVERS.map((server) => server.name).join(",")
	}));
	const safeUtcDate = plantNowAsUtc();
	try {
		const result = await processGlobalScrape(config, "ALL");
		const logEntries = SERVERS.map((srv) => {
			const serverData = result.perServerCounts[srv.name] || { total: 0 };
			const isSuccess = serverData.total > 0;
			return {
				timestamp: safeUtcDate,
				origin: "CRON",
				server: srv.name.toUpperCase(),
				shift: config.shiftName,
				status: isSuccess ? "SUCCESS" : "PENDING",
				message: isSuccess ? "" : "Ejecución unificada finalizada sin cambios detectados para este host.",
				records: Number(serverData.total) || 0,
				details: {
					upserted: isSuccess ? Math.round(serverData.total / result.count * result.upserted) : 0,
					modified: isSuccess ? Math.round(serverData.total / result.count * result.modified) : 0
				}
			};
		});
		await db.collection("SCRAPE_LOGS").insertMany(logEntries);
		if (trigger === TRIGGERS.CIERRE_T08) await pruneIntervalScrapeLogs(db);
		const failedHosts = Object.keys(result.hostErrors || {}).join(",");
		console.log(logLine("cron", "registrado", {
			collection: "SCRAPE_LOGS",
			origin: "CRON",
			shift: config.shiftName,
			intervals: result.count,
			upserted: result.upserted,
			modified: result.modified,
			hosts: logEntries.map((entry) => {
				const status = result.hostErrors?.[entry.server] ? "ERROR" : entry.status;
				return `${entry.server}:${status}/${entry.records}`;
			}).join(","),
			hostErrors: failedHosts
		}));
	} catch (err) {
		const errorEntries = SERVERS.map((srv) => ({
			timestamp: safeUtcDate,
			origin: "CRON",
			server: srv.name.toUpperCase(),
			shift: config.shiftName,
			status: "ERROR",
			message: err.message,
			records: 0,
			details: {
				upserted: 0,
				modified: 0
			}
		}));
		console.error(logLine("cron", "fallo", {
			origin: "CRON",
			trigger: triggerName,
			shift: config.shiftName,
			collection: "SCRAPE_LOGS",
			status: "ERROR",
			servers: SERVERS.map((server) => server.name).join(",")
		}), err);
		try {
			await db.collection("SCRAPE_LOGS").insertMany(errorEntries);
			if (trigger === TRIGGERS.CIERRE_T08) await pruneIntervalScrapeLogs(db);
		} catch (logErr) {
			console.error(logLine("cron", "bitacora fallida", {
				collection: "SCRAPE_LOGS",
				origin: "CRON",
				shift: config.shiftName,
				status: "ERROR"
			}), logErr);
		}
	}
}
/**
* Expresión cron para el cierre de un turno: un minuto después de su hora de fin.
* @param {string} endHHMM - Hora de fin del turno ("16:10")
* @param {string} daysOfWeek - Campo día-de-semana de cron ("1-5" o "*")
*/
function closingCronExpr(endHHMM, daysOfWeek) {
	const minutes = toMinutes(endHHMM) + 1;
	return `${minutes % 60} ${Math.floor(minutes / 60)} * * ${daysOfWeek}`;
}
/**
* Inicializador Planificador de Tareas
*/
function initCron() {
	const instanceId = process.env.NODE_APP_INSTANCE || "0";
	if (instanceId !== "0") {
		console.log(logLine("cron", "pasivo", {
			instance: instanceId,
			reason: "solo-instancia-0-consulta-erp"
		}));
		return;
	}
	console.log(logLine("cron", "planificadores", {
		instance: 0,
		tz: PLANT_TZ,
		interval: "*/15",
		cierreNormal: "T09 16:11, T25 22:17",
		cierreEspecial: "T09 14:41, T25 22:41",
		cierreT08: "06:41"
	}));
	const opts = { timezone: PLANT_TZ };
	const [normalT09, normalT25, t08] = SHIFT_SCHEDULES.NORMAL;
	const [specialT09, specialT25] = SHIFT_SCHEDULES.SPECIAL;
	cron.schedule("*/15 * * * *", () => runScraper(TRIGGERS.INTERVAL), opts);
	cron.schedule(closingCronExpr(normalT09.end, "1-5"), () => runScraper(TRIGGERS.CIERRE_T09_NORMAL), opts);
	cron.schedule(closingCronExpr(normalT25.end, "1-5"), () => runScraper(TRIGGERS.CIERRE_T25_NORMAL), opts);
	cron.schedule(closingCronExpr(specialT09.end, "*"), () => runScraper(TRIGGERS.CIERRE_T09_SPECIAL), opts);
	cron.schedule(closingCronExpr(specialT25.end, "*"), () => runScraper(TRIGGERS.CIERRE_T25_SPECIAL), opts);
	cron.schedule(closingCronExpr(t08.end, "*"), () => runScraper(TRIGGERS.CIERRE_T08), opts);
}

export { ACTIVE_SERVERS as A, SCRAPE_PROCESSES as S, isScrapeRunning as a, initCron as i, processGlobalScrape as p };
//# sourceMappingURL=cron-CYPUTNmR.js.map
