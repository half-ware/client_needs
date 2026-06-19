/**
 * HALFWARE — Gantt Projets
 * clients_needs/clients_needs/page/hw_projects/hw_projects.js
 * frappe-gantt v0.6.1
 */

frappe.pages["hw-projects"].on_page_load = function (wrapper) {

    const loadGantt = () => new Promise((resolve, reject) => {
        if (window.Gantt) return resolve();
        if (!document.querySelector('link[data-frappe-gantt]')) {
            const link = document.createElement("link");
            link.rel = "stylesheet";
            link.setAttribute("data-frappe-gantt", "1");
            link.href = "/assets/frappe/node_modules/frappe-gantt/dist/frappe-gantt.css";
            document.head.appendChild(link);
        }
        const script = document.createElement("script");
        script.src = "/assets/frappe/node_modules/frappe-gantt/dist/frappe-gantt.js";
        script.onload  = () => window.Gantt ? resolve() : reject(new Error("window.Gantt undefined"));
        script.onerror = () => reject(new Error("Echec chargement frappe-gantt.js"));
        document.head.appendChild(script);
    });

    loadGantt()
        .then(() => _initPage(wrapper))
        .catch((err) => {
            console.error("[hw_projects]", err);
            frappe.msgprint({ title: __("Erreur"), message: err.message, indicator: "red" });
        });
};


function _initPage(wrapper) {

    const page = frappe.ui.make_app_page({
        parent: wrapper,
        title: __("Gantt Projets"),
        single_column: true,
    });

    page.add_field({
        fieldtype: "Link", fieldname: "project", options: "Project",
        label: __("Projet"),
        change() { ganttView.reload(); },
    });

    page.add_field({
        fieldtype: "Select", fieldname: "view_mode",
        label: __("Vue"),
        options: [
            { value: "Quarter Day", label: __("Quart de jour") },
            { value: "Half Day",    label: __("Demi-journée")  },
            { value: "Day",         label: __("Jour")          },
            { value: "Week",        label: __("Semaine")       },
            { value: "Month",       label: __("Mois")          },
            { value: "Quarter",     label: __("Trimestre")     },
        ],
        default: "Month",
        change() { ganttView.setViewMode(page.fields_dict.view_mode.get_value()); },
    });

    page.add_button(__("Zoom +"),       () => ganttView.zoomIn(),      { icon: "fa fa-search-plus"  });
    page.add_button(__("Zoom -"),       () => ganttView.zoomOut(),     { icon: "fa fa-search-minus" });
    page.add_button(__("Aujourd'hui"),  () => ganttView.goToToday(),   { icon: "fa fa-crosshairs"   });
    page.add_button(__("Tout déplier"), () => ganttView.expandAll(),   { icon: "fa fa-expand"       });
    page.add_button(__("Tout plier"),   () => ganttView.collapseAll(), { icon: "fa fa-compress"     });

    $(`
        <div class="hw-gantt-scroll" id="hw-gantt-scroll">
            <div class="hw-gantt-inner" id="hw-gantt-inner">
                <div id="hw-gantt-area"></div>
            </div>
        </div>
        <div class="hw-gantt-loading" id="hw-gantt-loading">
            <div class="hw-gantt-spinner"></div>
            <span>${__("Chargement...")}</span>
        </div>
    `).appendTo(page.body);

    const ganttView = {
        ganttInstance: null,
        allTasks:    [],
        allProjects: {},
        flatList:    [],
        collapsed:   new Set(),
        viewMode:    "Month",
        zoomScale:   1.0,
        ZOOM_STEP:   0.15,
        MIN_ZOOM:    0.3,
        MAX_ZOOM:    3.0,

        async reload() {
            this.showLoading(true);
            this.zoomScale = 1.0;
            try {
                const project = page.fields_dict.project.get_value() || null;
                const res = await frappe.call({
                    method: "clients_needs.clients_needs.page.hw_projects.hw_projects.get_gantt_data",
                    args: { project },
                });
                this.allTasks    = res.message.tasks    || [];
                this.allProjects = res.message.projects || {};
                this.collapsed.clear();
                this.build();
            } catch (e) {
                frappe.msgprint(__("Erreur lors du chargement des tâches."));
                console.error(e);
            } finally {
                this.showLoading(false);
            }
        },

        build() {
            const byName = {};
            this.allTasks.forEach(t => (byName[t.name] = { ...t, _children: [] }));
            const roots = [];
            this.allTasks.forEach(t => {
                if (t.parent_task && byName[t.parent_task])
                    byName[t.parent_task]._children.push(byName[t.name]);
                else roots.push(byName[t.name]);
            });
            const byProject = {}, noProject = [];
            roots.forEach(t => {
                if (t.project) (byProject[t.project] = byProject[t.project] || []).push(t);
                else noProject.push(t);
            });
            const flat = [];

            const pushGroup = (projectKey, projectTasks) => {
                const proj        = this.allProjects[projectKey] || {};
                const groupId     = `__group__${projectKey}`;
                const isCollapsed = this.collapsed.has(groupId);
                const dates       = projectTasks.flatMap(t => collectDates(t)).sort();
                const groupStart  = proj.expected_start_date || dates[0] || frappe.datetime.get_today();
                const groupEnd    = proj.expected_end_date   || dates[dates.length-1]
                                    || frappe.datetime.add_days(groupStart, 7);
                flat.push({
                    id: groupId, name: proj.project_name || projectKey,
                    start: groupStart, end: groupEnd,
                    progress: proj.percent_complete || 0,
                    custom_class: "hw-group",
                    _is_group: true, _collapsed: isCollapsed,
                });
                if (!isCollapsed) projectTasks.forEach(t => pushTask(t, 1));
            };

            const pushTask = (node, depth) => {
                const isParent    = node._children.length > 0;
                const isCollapsed = this.collapsed.has(node.name);
                flat.push({
                    id: node.name, name: node.subject,
                    start: node.exp_start_date || frappe.datetime.get_today(),
                    end:   node.exp_end_date
                           || frappe.datetime.add_days(
                               node.exp_start_date || frappe.datetime.get_today(), 1),
                    progress:     node.progress || 0,
                    // ── السهام محذوفة: لا نمرر dependencies أبداً ──
                    dependencies: "",
                    custom_class: isParent ? "hw-parent" : "hw-leaf",
                    _is_group: false, _is_parent: isParent,
                    _collapsed: isCollapsed, _depth: depth, _raw: node,
                });
                if (isParent && !isCollapsed)
                    node._children.forEach(c => pushTask(c, depth + 1));
            };

            Object.entries(byProject).forEach(([k, v]) => pushGroup(k, v));
            noProject.forEach(t => pushTask(t, 0));
            this.flatList = flat;
            this.render();
        },

        _frappeMode() {
            return this.viewMode === "Quarter" ? "Month" : this.viewMode;
        },

        render() {
            const $area = document.getElementById("hw-gantt-area");
            if (this.ganttInstance) {
                this.ganttInstance.$svg && (this.ganttInstance.$svg.innerHTML = "");
                this.ganttInstance = null;
            }
            $area.innerHTML = "";

            const ganttTasks = this.flatList.map(r => ({
                id: r.id, name: r.name,
                start: r.start, end: r.end,
                progress: r.progress,
                // ── dependencies toujours vide → aucune flèche ──
                dependencies: "",
                custom_class: r.custom_class || "",
            }));

            if (!ganttTasks.length) {
                $area.innerHTML = `<div class="hw-gantt-empty">${__("Aucune tâche.")}</div>`;
                return;
            }

            this.ganttInstance = new window.Gantt("#hw-gantt-area", ganttTasks, {
                view_mode:         this._frappeMode(),
                date_format:       "YYYY-MM-DD",
                bar_height:        20,
                bar_corner_radius: 2,
                arrow_curve:       4,
                padding:           14,
                padding_left:      280,
                language:          frappe.boot.lang || "fr",
                on_click: (task) => {
                    const row = this.flatList.find(r => r.id === task.id);
                    if (!row) return;
                    if (row._is_group || row._is_parent) this.toggleGroup(task.id);
                    else if (row._raw) frappe.set_route("Form", "Task", task.id);
                },
                on_date_change: async (task, start, end) => {
                    if (task.id.startsWith("__group__")) return;
                    await frappe.call({
                        method: "clients_needs.clients_needs.page.hw_projects.hw_projects.update_task_dates",
                        args: {
                            task_name:  task.id,
                            start_date: frappe.datetime.obj_to_str(start),
                            end_date:   frappe.datetime.obj_to_str(end),
                        },
                    });
                },
                on_progress_change: async (task, progress) => {
                    if (task.id.startsWith("__group__")) return;
                    await frappe.call({
                        method: "clients_needs.clients_needs.page.hw_projects.hw_projects.update_task_progress",
                        args: { task_name: task.id, progress },
                    });
                },
            });

            requestAnimationFrame(() => requestAnimationFrame(() => {
                this._applyZoom();
                this._postProcess();
            }));
        },

        _applyZoom() {
            const svg   = document.querySelector("#hw-gantt-area svg");
            const inner = document.getElementById("hw-gantt-inner");
            if (!svg || !inner) return;
            const naturalW = parseFloat(svg.getAttribute("width"))
                          || svg.getBoundingClientRect().width / this.zoomScale;
            const naturalH = parseFloat(svg.getAttribute("height"))
                          || svg.getBoundingClientRect().height / this.zoomScale;
            svg.style.transformOrigin = "0 0";
            svg.style.transform       = `scale(${this.zoomScale})`;
            svg.style.display         = "block";
            inner.style.width     = (naturalW * this.zoomScale) + "px";
            inner.style.minWidth  = (naturalW * this.zoomScale) + "px";
            inner.style.height    = (naturalH * this.zoomScale) + "px";
            inner.style.minHeight = (naturalH * this.zoomScale) + "px";
        },

        zoomIn() {
            this.zoomScale = Math.min(+(this.zoomScale + this.ZOOM_STEP).toFixed(2), this.MAX_ZOOM);
            this._applyZoom();
        },
        zoomOut() {
            this.zoomScale = Math.max(+(this.zoomScale - this.ZOOM_STEP).toFixed(2), this.MIN_ZOOM);
            this._applyZoom();
        },

        goToToday() {
            if (!this.ganttInstance) return;
            if (typeof this.ganttInstance.scroll_today === "function") {
                this.ganttInstance.scroll_today();
                const area   = document.getElementById("hw-gantt-area");
                const scroll = document.getElementById("hw-gantt-scroll");
                if (area && scroll) {
                    requestAnimationFrame(() => {
                        scroll.scrollLeft = area.scrollLeft;
                        area.scrollLeft   = 0;
                    });
                }
                return;
            }
            const scroll = document.getElementById("hw-gantt-scroll");
            const svg    = document.querySelector("#hw-gantt-area svg");
            if (!scroll || !svg) return;
            const today = svg.querySelector(".today-highlight");
            if (today) {
                const x = parseFloat(today.getAttribute("x") || 0);
                scroll.scrollLeft = Math.max(0, x * this.zoomScale - scroll.clientWidth / 2);
            }
        },

        _postProcess() {
            const svg = document.querySelector("#hw-gantt-area svg");
            if (!svg) return;
            this._styleGroupBars(svg);
            this._repositionLabels(svg);
            if (this.viewMode === "Quarter") this._injectQuarterHeader(svg);
        },

        _styleGroupBars(svg) {
            // Nettoyer les anciens triangles custom
            svg.querySelectorAll(".hw-group-arrow").forEach(el => el.remove());

            // Fabrique un triangle SVG
            const mkTriangle = (pts, color) => {
                const t = document.createElementNS("http://www.w3.org/2000/svg", "polygon");
                t.setAttribute("points", pts);
                t.setAttribute("fill", color);
                t.classList.add("hw-group-arrow");
                return t;
            };

            // ── GROUPE PROJET : barre mince 8px + triangles ──────────────
            svg.querySelectorAll(".bar-wrapper.hw-group").forEach(g => {
                const bar = g.querySelector(".bar");
                if (!bar) return;
                const x     = parseFloat(bar.getAttribute("x") || 0);
                const yOrig = parseFloat(bar.getAttribute("y") || 0);
                const w     = parseFloat(bar.getAttribute("width") || 0);
                const y     = yOrig + 6; // centrer 8px dans la hauteur 20px

                bar.setAttribute("y", y);
                bar.setAttribute("height", "8");
                bar.setAttribute("rx", "0");

                const bp = g.querySelector(".bar-progress");
                if (bp) {
                    bp.setAttribute("y", y);
                    bp.setAttribute("height", "8");
                    bp.setAttribute("rx", "0");
                }

                g.appendChild(mkTriangle(
                    `${x},${y+8} ${x+8},${y+16} ${x+16},${y+8}`,
                    "#2B3F5C"
                ));
                g.appendChild(mkTriangle(
                    `${x+w},${y+8} ${x+w-8},${y+16} ${x+w-16},${y+8}`,
                    "#2B3F5C"
                ));
            });

            // ── TÂCHE PARENT : identique au projet (barre 8px + triangles + couleur #1C2B3A) ──
            svg.querySelectorAll(".bar-wrapper.hw-parent").forEach(g => {
                const bar = g.querySelector(".bar");
                if (!bar) return;
                const x     = parseFloat(bar.getAttribute("x") || 0);
                const yOrig = parseFloat(bar.getAttribute("y") || 0);
                const w     = parseFloat(bar.getAttribute("width") || 0);
                const y     = yOrig + 6; // centrer 8px dans 20px

                bar.setAttribute("y", y);
                bar.setAttribute("height", "8");
                bar.setAttribute("rx", "0");
                bar.setAttribute("fill", "#1C2B3A");

                const bp = g.querySelector(".bar-progress");
                if (bp) {
                    bp.setAttribute("y", y);
                    bp.setAttribute("height", "8");
                    bp.setAttribute("rx", "0");
                    bp.setAttribute("fill", "#2E5FA3");
                }

                g.appendChild(mkTriangle(
                    `${x},${y+8} ${x+8},${y+16} ${x+16},${y+8}`,
                    "#1C2B3A"
                ));
                g.appendChild(mkTriangle(
                    `${x+w},${y+8} ${x+w-8},${y+16} ${x+w-16},${y+8}`,
                    "#1C2B3A"
                ));
            });
        },

        _repositionLabels(svg) {
            // Supprimer les anciens labels custom
            svg.querySelectorAll(".hw-custom-label").forEach(el => el.remove());

            svg.querySelectorAll(".bar-wrapper").forEach(g => {
                const bar   = g.querySelector(".bar");
                const label = g.querySelector(".bar-label");
                if (!bar || !label) return;

                const barX = parseFloat(bar.getAttribute("x") || 0);
                const barY = parseFloat(bar.getAttribute("y") || 0);
                const barW = parseFloat(bar.getAttribute("width") || 0);
                const barH = parseFloat(bar.getAttribute("height") || 20);
                const text = label.textContent.trim();
                if (!text) return;

                // Masquer le label original (intérieur barre)
                label.setAttribute("fill", "transparent");
                label.setAttribute("opacity", "0");

                const isGroup  = g.classList.contains("hw-group");
                const isParent = g.classList.contains("hw-parent");

                const newLabel = document.createElementNS("http://www.w3.org/2000/svg", "text");
                newLabel.classList.add("hw-custom-label");
                newLabel.setAttribute("font-family", "'Segoe UI', system-ui, sans-serif");
                newLabel.setAttribute("pointer-events", "none");

                if (isGroup) {
                    // Groupe projet → label AU-DESSUS, aligné à gauche
                    newLabel.setAttribute("x", barX);
                    newLabel.setAttribute("y", barY - 3);
                    newLabel.setAttribute("text-anchor", "start");
                    newLabel.setAttribute("font-size", "10");
                    newLabel.setAttribute("font-weight", "700");
                    newLabel.setAttribute("fill", "#2B3F5C");
                } else if (isParent) {
                    // Tâche parent → label AU-DESSUS, même style que groupe projet
                    newLabel.setAttribute("x", barX);
                    newLabel.setAttribute("y", barY - 3);
                    newLabel.setAttribute("text-anchor", "start");
                    newLabel.setAttribute("font-size", "10");
                    newLabel.setAttribute("font-weight", "700");
                    newLabel.setAttribute("fill", "#1C2B3A");
                } else if (barW >= 40) {
                    // Barre feuille assez large → label À DROITE
                    newLabel.setAttribute("x", barX + barW + 5);
                    newLabel.setAttribute("y", barY + barH / 2 + 4);
                    newLabel.setAttribute("text-anchor", "start");
                    newLabel.setAttribute("font-size", "10");
                    newLabel.setAttribute("font-weight", "500");
                    newLabel.setAttribute("fill", "#1a1a2e");
                } else {
                    // Barre feuille courte → label AU-DESSUS centré
                    newLabel.setAttribute("x", barX + barW / 2);
                    newLabel.setAttribute("y", barY - 3);
                    newLabel.setAttribute("text-anchor", "middle");
                    newLabel.setAttribute("font-size", "10");
                    newLabel.setAttribute("font-weight", "500");
                    newLabel.setAttribute("fill", "#1a1a2e");
                }

                newLabel.textContent = text;
                g.appendChild(newLabel);
            });
        },

        _injectQuarterHeader(svg) {
            svg.querySelectorAll(".hw-quarter-label").forEach(el => el.remove());
            const lowers = [...svg.querySelectorAll(".lower-text")]
                .map(el => ({ x: parseFloat(el.getAttribute("x") || 0), text: el.textContent.trim() }))
                .sort((a, b) => a.x - b.x);
            if (!lowers.length) return;
            for (let i = 0; i < lowers.length; i += 3) {
                const block = lowers.slice(i, i + 3);
                const xMid  = block[0].x + (block[block.length-1].x - block[0].x) / 2 + 40;
                const t = document.createElementNS("http://www.w3.org/2000/svg", "text");
                t.setAttribute("x", xMid);
                t.setAttribute("y", "18");
                t.setAttribute("text-anchor", "middle");
                t.setAttribute("class", "upper-text hw-quarter-label");
                t.setAttribute("fill", "#2B3F5C");
                t.setAttribute("font-weight", "700");
                t.setAttribute("font-size", "11");
                t.textContent = `T${Math.floor(i / 3) + 1}`;
                svg.appendChild(t);
            }
        },

        toggleGroup(id) {
            this.collapsed.has(id) ? this.collapsed.delete(id) : this.collapsed.add(id);
            this.build();
        },
        expandAll()  { this.collapsed.clear(); this.build(); },
        collapseAll() {
            this.flatList.forEach(r => {
                if (r._is_group || r._is_parent) this.collapsed.add(r.id);
            });
            this.build();
        },
        setViewMode(mode) {
            this.viewMode  = mode;
            this.zoomScale = 1.0;
            this.render();
        },
        showLoading(show) {
            const $el = document.getElementById("hw-gantt-loading");
            if ($el) $el.style.display = show ? "flex" : "none";
        },
    };

    function collectDates(node) {
        const d = [];
        if (node.exp_start_date) d.push(node.exp_start_date);
        if (node.exp_end_date)   d.push(node.exp_end_date);
        (node._children || []).forEach(c => d.push(...collectDates(c)));
        return d;
    }

    ganttView.reload();
}
