import { a4 as escape_html, a5 as attr_class, a6 as clsx$1, a7 as ensure_array_like, a2 as attr, X as derived } from './dev-yuvcodp0.js';
import { p as parseIsoDateUTC, b as getOperationalDateStr } from './plantTime-C7qAh_cg.js';
import { p as page } from './state-gOI7igwv.js';
import './shifts-BYGd7DZC.js';
import './client-D8PAN3RU.js';
import './internal-CF8bj8da.js';
import './index-DBqjc0Yf.js';

//#region src/routes/admin/export/+page.svelte
function _page($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		const COLLECTIONS = [
			{
				id: "OEES",
				label: "Production intervals",
				detail: "One row per machine interval, filtered by operating date.",
				dated: true,
				groups: [
					{
						id: "line",
						label: "Line",
						fields: [
							{
								id: "IDENTIFIER",
								name: "Interval key"
							},
							{
								id: "DISPLAY_ID",
								name: "ERP display"
							},
							{
								id: "MACHINE",
								name: "Machine"
							},
							{
								id: "STATION",
								name: "Station"
							},
							{
								id: "PROCESS",
								name: "Process"
							}
						]
					},
					{
						id: "part",
						label: "Part",
						fields: [
							{
								id: "PARTNUMBER",
								name: "Part number"
							},
							{
								id: "FAMILY",
								name: "Product family"
							},
							{
								id: "TYPE",
								name: "Product type"
							},
							{
								id: "LEVEL",
								name: "Taxonomy level"
							}
						]
					},
					{
						id: "output",
						label: "Output",
						fields: [
							{
								id: "OEEDATE",
								name: "Operating date"
							},
							{
								id: "DATETIME",
								name: "Interval time"
							},
							{
								id: "DURATION",
								name: "Minutes"
							},
							{
								id: "PRODUCED",
								name: "Pieces produced"
							},
							{
								id: "RATE",
								name: "Target rate"
							}
						]
					},
					{
						id: "quality",
						label: "Quality",
						fields: [
							{
								id: "QUALITY_PASS",
								name: "Pass"
							},
							{
								id: "QUALITY_FAIL",
								name: "Fail"
							},
							{
								id: "QUALITY_YIELD",
								name: "Yield %"
							}
						]
					},
					{
						id: "loss",
						label: "Downtime",
						fields: [{
							id: "TIME_LOST",
							name: "Lost minutes"
						}, {
							id: "TIME_LOST_COMMENT",
							name: "Failure splits"
						}]
					},
					{
						id: "source",
						label: "Source",
						fields: [
							{
								id: "SERVER_PROCESS",
								name: "Server operation"
							},
							{
								id: "SERVER_SOURCE",
								name: "Server source"
							},
							{
								id: "UPDATED_AT",
								name: "Last sync"
							}
						]
					}
				]
			},
			{
				id: "FAILURECODES",
				label: "Failure codes",
				detail: "The full failure-code catalog. No date filter.",
				dated: false,
				groups: [{
					id: "columns",
					label: "Columns",
					fields: [{
						id: "FAILURECODE",
						name: "Failure description"
					}]
				}]
			},
			{
				id: "ITEMS",
				label: "Part taxonomy",
				detail: "Family, type, and level for every part number.",
				dated: false,
				groups: [{
					id: "columns",
					label: "Columns",
					fields: [
						{
							id: "PARTNUMBER",
							name: "Part number"
						},
						{
							id: "FAMILY",
							name: "Product family"
						},
						{
							id: "TYPE",
							name: "Product type"
						},
						{
							id: "LEVEL",
							name: "Taxonomy level"
						}
					]
				}]
			},
			{
				id: "PART_CONVERSIONS",
				label: "Part conversions",
				detail: "Server part numbers mapped to the real part number.",
				dated: false,
				groups: [{
					id: "columns",
					label: "Columns",
					fields: [
						{
							id: "SERVER_PROCESS",
							name: "Server process"
						},
						{
							id: "SERVER_PARTNUMBER",
							name: "Server part number"
						},
						{
							id: "FAMILY",
							name: "Product family"
						},
						{
							id: "REAL_PARTNUMBER",
							name: "Real part number"
						},
						{
							id: "SERVER_SOURCE",
							name: "Server source"
						},
						{
							id: "UPDATED_AT",
							name: "Last update"
						}
					]
				}]
			},
			{
				id: "RATES",
				label: "Hourly rates",
				detail: "Theoretical rate for each part on each machine.",
				dated: false,
				groups: [{
					id: "columns",
					label: "Columns",
					fields: [
						{
							id: "PARTNUMBER",
							name: "Part number"
						},
						{
							id: "MACHINE",
							name: "Machine"
						},
						{
							id: "RATE",
							name: "Theoretical rate"
						}
					]
				}]
			},
			{
				id: "STATIONS",
				label: "Stations",
				detail: "Station code, machine, and process group.",
				dated: false,
				groups: [{
					id: "columns",
					label: "Columns",
					fields: [
						{
							id: "STATION",
							name: "Station code"
						},
						{
							id: "MACHINE",
							name: "Machine"
						},
						{
							id: "PROCESS",
							name: "Process group"
						}
					]
				}]
			}
		];
		const RANGE_PRESETS = [
			{
				id: "day",
				label: "Bar date"
			},
			{
				id: "7",
				label: "7 days"
			},
			{
				id: "30",
				label: "30 days"
			}
		];
		let selectedId = "OEES";
		let selectedFields = COLLECTIONS[0].groups.flatMap((group) => group.fields.map((field) => field.id));
		let rangeMode = "day";
		let fieldQuery = "";
		let isDownloading = false;
		let rowCount = null;
		const barDate = derived(() => {
			const raw = page.url.searchParams.get("date");
			return parseIsoDateUTC(raw) ? raw : getOperationalDateStr();
		});
		const current = derived(() => COLLECTIONS.find((item) => item.id === selectedId) ?? COLLECTIONS[0]);
		const allFields = derived(() => current().groups.flatMap((group) => group.fields));
		const span = derived(() => {
			return {
				from: barDate(),
				to: barDate()
			};
		});
		const fromDate = derived(() => span().from);
		const toDate = derived(() => span().to);
		const rangeInvalid = derived(() => current().dated && (!parseIsoDateUTC(fromDate()) || !parseIsoDateUTC(toDate()) || fromDate() > toDate()));
		const fileStamp = derived(() => {
			if (current().dated && parseIsoDateUTC(fromDate()) && parseIsoDateUTC(toDate()) && fromDate() <= toDate()) return fromDate() === toDate() ? fromDate() : `${fromDate()}_${toDate()}`;
			return getOperationalDateStr();
		});
		const fileName = derived(() => `CUSTOMEXPORT_${current().id}_${fileStamp()}.csv`);
		const exportFieldIds = derived(() => allFields().filter((field) => selectedFields.includes(field.id)).map((field) => field.id));
		const visibleGroups = derived(() => {
			const query = fieldQuery.trim().toLowerCase();
			return current().groups.map((group) => ({
				...group,
				fields: query ? group.fields.filter((field) => field.id.toLowerCase().includes(query) || field.name.toLowerCase().includes(query)) : group.fields
			})).filter((group) => group.fields.length > 0);
		});
		const rangeSentence = derived(() => {
			if (!current().dated) return "The bar date does not filter this catalog.";
			if (rangeInvalid()) return "The start date is after the end date.";
			return "Follows the operating date in the bar.";
		});
		const rangeTitle = derived(() => {
			if (!current().dated) return "Full table";
			if (rangeInvalid()) return "Invalid range";
			if (fromDate() === toDate()) return fromDate();
			return `${fromDate()} → ${toDate()}`;
		});
		const canExport = derived(() => exportFieldIds().length > 0 && !rangeInvalid() && rowCount !== 0);
		const exportLabel = derived(() => {
			if (exportFieldIds().length === 0) return "Select a column";
			if (rangeInvalid()) return "Fix the date range";
			return "Download CSV";
		});
		function groupSelected(group) {
			return group.fields.filter((field) => selectedFields.includes(field.id)).length;
		}
		$$renderer.push(`<div class="min-h-screen bg-[#F4F4F4] p-6 md:p-8"><main class="mx-auto w-full max-w-7xl space-y-8"><header class="flex flex-col gap-4 border-b-4 border-[#1A1A1A] pb-6 lg:flex-row lg:items-end lg:justify-between"><div class="flex flex-col gap-2"><span class="block text-[9px] font-black tracking-widest text-[#FF4F00] uppercase">Data</span> <h1 class="text-4xl font-black tracking-tighter text-[#1A1A1A] uppercase">Export</h1> <p class="max-w-3xl text-xs font-bold text-gray-500 uppercase">Download one collection as CSV. Production intervals follow the operating date in the bar.
					Catalogs export the full table.</p></div> <p class="max-w-xs font-mono text-[10px] font-bold text-gray-400 uppercase lg:text-right">${escape_html(fileName())}</p></header> <section class="grid grid-cols-1 gap-4 md:grid-cols-3" aria-label="What this export contains"><article class="border border-t-4 border-gray-200 border-t-[#1A1A1A] bg-white p-5 shadow-xl"><span class="text-[9px] font-black tracking-widest text-[#FF4F00] uppercase">Collection</span> <h2 class="mt-2 font-mono text-sm font-black tracking-tight text-[#1A1A1A]">${escape_html(current().id)}</h2> <p class="mt-3 text-[11px] leading-relaxed font-bold text-gray-500">${escape_html(current().detail)}</p></article> <article class="border border-t-4 border-gray-200 border-t-[#1A1A1A] bg-white p-5 shadow-xl"><span class="text-[9px] font-black tracking-widest text-[#FF4F00] uppercase">Range</span> <h2 class="mt-2 font-mono text-sm font-black tracking-tight text-[#1A1A1A]">${escape_html(rangeTitle())}</h2> <p class="mt-3 text-[11px] leading-relaxed font-bold text-gray-500">${escape_html(rangeSentence())}</p></article> <article${attr_class(clsx$1(["border border-gray-200 bg-white p-5 shadow-xl", "border-t-4 border-t-[#1A1A1A]"]))}><span class="text-[9px] font-black tracking-widest text-[#FF4F00] uppercase">${escape_html(current().dated ? "Rows in range" : "Rows in catalog")}</span> <h2 class="mt-2 font-mono text-3xl font-black tracking-tighter text-[#1A1A1A]">`);
		$$renderer.push("<!--[0-->");
		$$renderer.push(`…`);
		$$renderer.push(`<!--]--></h2> <p class="mt-3 text-[11px] leading-relaxed font-bold text-gray-500">${escape_html(exportFieldIds().length)} of ${escape_html(allFields().length)} columns `);
		$$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--></p></article></section> <div class="grid grid-cols-1 items-start gap-8 lg:grid-cols-3"><section class="border border-gray-200 bg-white shadow-xl lg:sticky lg:top-6"><div class="space-y-4 border-b border-gray-100 px-5 py-4">`);
		if (current().dated) {
			$$renderer.push("<!--[0-->");
			$$renderer.push(`<div><h2 class="text-[11px] font-black tracking-widest text-[#1A1A1A] uppercase">Operating range</h2> <div class="mt-3 grid grid-cols-3 border border-gray-200" role="group" aria-label="Date presets"><!--[-->`);
			const each_array = ensure_array_like(RANGE_PRESETS);
			for (let $$index = 0, $$length = each_array.length; $$index < $$length; $$index++) {
				let preset = each_array[$$index];
				$$renderer.push(`<button type="button"${attr("aria-pressed", rangeMode === preset.id)}${attr("disabled", isDownloading, true)}${attr_class(clsx$1(["cursor-pointer border-l border-gray-200 px-2 py-2 text-[9px] font-black tracking-widest uppercase first:border-l-0 disabled:cursor-wait", rangeMode === preset.id ? "bg-[#1A1A1A] text-white" : "bg-white text-gray-500 hover:text-[#1A1A1A]"]))}>${escape_html(preset.label)}</button>`);
			}
			$$renderer.push(`<!--]--></div> <div class="mt-3 grid grid-cols-2 gap-3"><div class="flex flex-col gap-1.5"><label for="from-date" class="text-[9px] font-black tracking-widest text-gray-400 uppercase">From</label> <input id="from-date" type="date"${attr("value", fromDate())}${attr("disabled", isDownloading, true)} class="w-full border border-gray-200 p-2 font-mono text-xs font-bold text-[#1A1A1A] outline-none focus:border-[#FF4F00]"/></div> <div class="flex flex-col gap-1.5"><label for="to-date" class="text-[9px] font-black tracking-widest text-gray-400 uppercase">To</label> <input id="to-date" type="date"${attr("value", toDate())}${attr("disabled", isDownloading, true)} class="w-full border border-gray-200 p-2 font-mono text-xs font-bold text-[#1A1A1A] outline-none focus:border-[#FF4F00]"/></div></div> `);
			$$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--></div>`);
		} else {
			$$renderer.push("<!--[-1-->");
			$$renderer.push(`<p class="border-l-4 border-gray-300 bg-gray-50 px-3 py-2 text-[10px] font-bold text-gray-500 uppercase">This catalog has no operating date. The file is the full table.</p>`);
		}
		$$renderer.push(`<!--]--> <div class="space-y-3">`);
		$$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--> `);
		$$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--> <button type="button"${attr("disabled", !canExport(), true)}${attr("aria-busy", isDownloading)}${attr_class(clsx$1(["w-full py-3 text-[10px] font-black tracking-widest text-white uppercase transition-colors", canExport() ? "cursor-pointer bg-[#1A1A1A] hover:bg-[#FF4F00]" : "cursor-not-allowed bg-gray-300"]))}>${escape_html(exportLabel())}</button></div></div> <div class="border-b border-gray-100 px-5 py-4"><h2 class="text-[11px] font-black tracking-widest text-[#1A1A1A] uppercase">Collection</h2></div> <div role="radiogroup" aria-label="Collection" class="flex flex-col"><!--[-->`);
		const each_array_1 = ensure_array_like(COLLECTIONS);
		for (let $$index_1 = 0, $$length = each_array_1.length; $$index_1 < $$length; $$index_1++) {
			let item = each_array_1[$$index_1];
			$$renderer.push(`<button type="button" role="radio"${attr("aria-checked", selectedId === item.id)}${attr("disabled", isDownloading, true)}${attr_class(clsx$1(["flex cursor-pointer items-baseline justify-between gap-3 border-b border-gray-100 px-5 py-2.5 text-left last:border-b-0 disabled:cursor-wait", {
				"bg-[#1A1A1A] text-white": selectedId === item.id,
				"bg-white text-[#1A1A1A] hover:bg-gray-50": selectedId !== item.id
			}]))}><span class="font-mono text-[10px] font-black tracking-widest">${escape_html(item.id)}</span> <span${attr_class(clsx$1(["truncate text-[10px] font-bold uppercase", selectedId === item.id ? "text-white/70" : "text-gray-400"]))}>${escape_html(item.label)}</span></button>`);
		}
		$$renderer.push(`<!--]--></div></section> <section class="border border-gray-200 bg-white shadow-xl lg:col-span-2"><header class="flex flex-col gap-3 border-b border-gray-100 px-5 py-4 sm:flex-row sm:items-end sm:justify-between"><div><h2 class="text-[11px] font-black tracking-widest text-[#1A1A1A] uppercase">Columns</h2> <p class="mt-1 text-[10px] font-bold text-gray-400 uppercase">Written in this order. ${escape_html(exportFieldIds().length)} selected.</p></div> <div class="flex flex-wrap items-center gap-2"><label class="sr-only" for="column-filter">Find a column</label> <input id="column-filter" type="search" placeholder="Find a column"${attr("value", fieldQuery)}${attr("disabled", isDownloading, true)} class="w-40 border border-gray-200 px-2 py-1.5 text-[10px] font-bold text-[#1A1A1A] uppercase outline-none placeholder:text-gray-400 focus:border-[#FF4F00]"/> <button type="button"${attr("disabled", isDownloading, true)} class="cursor-pointer border border-gray-300 bg-gray-100 px-2 py-1.5 text-[9px] font-black tracking-widest text-[#1A1A1A] uppercase hover:bg-[#1A1A1A] hover:text-white disabled:cursor-wait">All</button> <button type="button"${attr("disabled", isDownloading, true)} class="cursor-pointer border border-gray-300 bg-gray-100 px-2 py-1.5 text-[9px] font-black tracking-widest text-[#1A1A1A] uppercase hover:bg-[#FF4F00] hover:text-white disabled:cursor-wait">None</button></div></header> `);
		if (visibleGroups().length === 0) {
			$$renderer.push("<!--[0-->");
			$$renderer.push(`<p class="px-5 py-8 text-[11px] font-bold text-gray-400 uppercase">No column matches “${escape_html(fieldQuery.trim())}”.</p>`);
		} else {
			$$renderer.push("<!--[-1-->");
			$$renderer.push(`<div class="divide-y divide-gray-100"><!--[-->`);
			const each_array_2 = ensure_array_like(visibleGroups());
			for (let $$index_3 = 0, $$length = each_array_2.length; $$index_3 < $$length; $$index_3++) {
				let group = each_array_2[$$index_3];
				const source = current().groups.find((item) => item.id === group.id) ?? group;
				$$renderer.push(`<div class="px-5 py-4">`);
				if (current().groups.length > 1) {
					$$renderer.push("<!--[0-->");
					const picked = groupSelected(source);
					$$renderer.push(`<div class="mb-3 flex items-center justify-between gap-3"><h3 class="text-[10px] font-black tracking-widest text-[#FF4F00] uppercase">${escape_html(group.label)} <span class="text-gray-400">${escape_html(picked)}/${escape_html(source.fields.length)}</span></h3> <button type="button"${attr("disabled", isDownloading, true)} class="cursor-pointer text-[9px] font-black tracking-widest text-gray-400 uppercase hover:text-[#1A1A1A] disabled:cursor-wait">${escape_html(picked === source.fields.length ? "Clear group" : "Select group")}</button></div>`);
				} else $$renderer.push("<!--[-1-->");
				$$renderer.push(`<!--]--> <div class="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-3"><!--[-->`);
				const each_array_3 = ensure_array_like(group.fields);
				for (let $$index_2 = 0, $$length = each_array_3.length; $$index_2 < $$length; $$index_2++) {
					let field = each_array_3[$$index_2];
					const on = selectedFields.includes(field.id);
					$$renderer.push(`<label${attr_class(clsx$1(["flex cursor-pointer items-start gap-3 border p-3", on ? "border-[#FF4F00] bg-[#FFF6F1]" : "border-gray-200 bg-white hover:border-gray-400"]))}><input type="checkbox"${attr("value", field.id)}${attr("checked", selectedFields.includes(field.id), true)}${attr("disabled", isDownloading, true)} class="mt-0.5 h-4 w-4 accent-[#FF4F00]"/> <span class="min-w-0"><span class="block font-mono text-[11px] font-black text-[#1A1A1A]">${escape_html(field.id)}</span> <span class="mt-0.5 block text-[9px] font-bold tracking-tight text-gray-400 uppercase">${escape_html(field.name)}</span></span></label>`);
				}
				$$renderer.push(`<!--]--></div></div>`);
			}
			$$renderer.push(`<!--]--></div>`);
		}
		$$renderer.push(`<!--]--></section></div></main></div>`);
	});
}

export { _page as default };
//# sourceMappingURL=_page.svelte-DxqvUvOU.js.map
