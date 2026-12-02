import { a2 as attr, a4 as escape_html, a7 as ensure_array_like, a5 as attr_class, a3 as stringify, X as derived } from './dev-yuvcodp0.js';

//#region src/routes/admin/backflush/+page.svelte
function _page($$renderer, $$props) {
	$$renderer.component(($$renderer) => {
		let { data, form } = $$props;
		let part = data.query || "";
		const chain = derived(() => data.chain);
		const steps = derived(() => chain()?.steps || []);
		const gaps = derived(() => chain()?.gaps || []);
		function label(step) {
			if (!step.mapped) return "Stays on this number";
			if (step.same) return "Already this number";
			return "Backflush";
		}
		$$renderer.push(`<div class="min-h-screen bg-[#F4F4F4] p-8"><main class="mx-auto w-full max-w-5xl space-y-8"><header class="flex flex-col gap-4 border-b-4 border-[#1A1A1A] pb-6"><div class="flex flex-col gap-2"><span class="block text-[9px] font-black tracking-widest text-[#FF4F00] uppercase">PART_CONVERSIONS</span> <h1 class="text-4xl font-black tracking-tighter text-[#1A1A1A] uppercase">Backflush</h1> <p class="max-w-3xl text-xs font-bold text-gray-500 uppercase">The chain is the conversion catalog. A module shows every process back to laser. A board shows only the processes behind that board.</p></div> <form method="GET" class="flex flex-wrap items-end gap-3"><label class="flex flex-col gap-1 text-[9px] font-black tracking-widest text-gray-400 uppercase">Part number <input name="part"${attr("value", part)} maxlength="8" class="w-48 border border-gray-300 bg-white px-3 py-2 font-mono text-xs font-bold outline-none focus:border-[#FF4F00]" placeholder="28903195"/></label> <button class="bg-[#1A1A1A] px-4 py-2 text-[10px] font-black tracking-widest text-white uppercase">Show chain</button></form></header> `);
		if (form?.message) {
			$$renderer.push("<!--[0-->");
			$$renderer.push(`<p class="border-l-4 border-red-600 bg-red-50 px-4 py-3 text-[11px] font-black text-red-700 uppercase">${escape_html(form.message)}</p>`);
		} else if (form?.filled) {
			$$renderer.push("<!--[1-->");
			$$renderer.push(`<p class="border-l-4 border-green-600 bg-green-50 px-4 py-3 text-[11px] font-black text-green-800 uppercase">${escape_html(form.part)} now converts ${escape_html(form.written.join(", ") || "nothing new")} to ${escape_html(form.real)} in PART_CONVERSIONS.</p>`);
		} else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--> `);
		if (chain()?.error) {
			$$renderer.push("<!--[0-->");
			$$renderer.push(`<p class="border-l-4 border-red-600 bg-red-50 px-4 py-3 text-[11px] font-black text-red-700 uppercase">${escape_html(chain().error)}</p>`);
		} else if (chain()) {
			$$renderer.push("<!--[1-->");
			$$renderer.push(`<section class="space-y-3"><div class="flex flex-wrap items-end justify-between gap-3"><div><h2 class="font-mono text-2xl font-black text-[#1A1A1A]">${escape_html(chain().part)}</h2> <p class="text-[11px] font-black tracking-widest text-gray-500 uppercase">${escape_html(chain().type || "Unassigned")} · ${escape_html(chain().level || "No level")} · ${escape_html(chain().family || "No family")}
							· ${escape_html(chain().scope === "board" ? "Processes behind this board" : "Full chain, last process first")}</p></div></div> `);
			if (gaps().length) {
				$$renderer.push("<!--[0-->");
				$$renderer.push(`<form method="POST" action="?/fill" class="flex flex-wrap items-center justify-between gap-3 border border-[#FF4F00] bg-orange-50 px-4 py-3"><p class="text-[11px] font-black text-[#9a3412] uppercase">${escape_html(gaps().map((gap) => gap.process).join(", "))} missing in PART_CONVERSIONS. ${escape_html(gaps()[0].via)} already names board ${escape_html(gaps()[0].real)}.</p> <input type="hidden" name="part"${attr("value", chain().part)}/> <button class="bg-[#FF4F00] px-3 py-2 text-[10px] font-black tracking-widest text-white uppercase">Write conversions</button></form>`);
			} else $$renderer.push("<!--[-1-->");
			$$renderer.push(`<!--]--> <div class="overflow-x-auto border border-gray-200 bg-white shadow-xl"><table class="w-full min-w-[720px] border-collapse text-left"><thead><tr class="bg-[#1A1A1A] text-[9px] font-black tracking-wider text-white uppercase"><th class="p-3">Process</th><th class="p-3">ERP process</th><th class="p-3">Real part</th><th class="p-3">Level</th><th class="p-3">Link</th></tr></thead><tbody>`);
			const each_array = ensure_array_like(steps());
			if (each_array.length !== 0) {
				$$renderer.push("<!--[-->");
				for (let $$index = 0, $$length = each_array.length; $$index < $$length; $$index++) {
					let step = each_array[$$index];
					$$renderer.push(`<tr class="border-t border-gray-100 text-xs font-bold text-[#1A1A1A]"><td class="p-3">${escape_html(step.process)}</td><td class="p-3 font-mono text-[11px] text-gray-500">${escape_html(step.serverProcess || "—")}</td><td class="p-3"><a class="font-mono underline decoration-gray-300 underline-offset-2"${attr("href", `/admin/backflush?part=${step.real}`)}>${escape_html(step.real)}</a> `);
					if (step.realFamily) {
						$$renderer.push("<!--[0-->");
						$$renderer.push(`<span class="ml-2 text-[10px] text-gray-400 uppercase">${escape_html(step.realFamily)}</span>`);
					} else $$renderer.push("<!--[-1-->");
					$$renderer.push(`<!--]--></td><td class="p-3 uppercase">${escape_html(step.realLevel || "—")}</td><td${attr_class(`p-3 text-[10px] tracking-widest uppercase ${stringify(step.mapped && !step.same ? "text-[#FF4F00]" : "text-gray-400")}`)}>${escape_html(label(step))}</td></tr>`);
				}
			} else {
				$$renderer.push("<!--[!-->");
				$$renderer.push(`<tr><td colspan="5" class="p-6 text-center text-[11px] font-black text-gray-400 uppercase">Nothing sits behind this part.</td></tr>`);
			}
			$$renderer.push(`<!--]--></tbody></table></div></section>`);
		} else $$renderer.push("<!--[-1-->");
		$$renderer.push(`<!--]--></main></div>`);
	});
}

export { _page as default };
//# sourceMappingURL=_page.svelte-DwAiKA0D.js.map
