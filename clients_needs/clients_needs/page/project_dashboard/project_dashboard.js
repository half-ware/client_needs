frappe.pages['project-dashboard'].on_page_load = function(wrapper) {

	var page = frappe.ui.make_app_page({
		parent: wrapper,
		title: 'Tableau de Bord Projets',
		single_column: true
	});

	/* ── Styles ────────────────────────────────────────────────────── */
	$('<style id="hw-db-style">').text(`
		.hw-db { padding: 16px 16px; }
		.hw-top { display: flex; align-items: center; justify-content: space-between;
			margin-bottom: 20px; flex-wrap: wrap; gap: 10px; }
		.hw-page-sub { font-size: 12px; color: var(--text-muted); margin-top: 3px; }

		.hw-filters { display: flex; gap: 8px; flex-wrap: wrap; align-items: center; }
		.hw-select { font-size: 13px; padding: 5px 10px; border: 1px solid var(--border-color);
			border-radius: 6px; background: var(--card-bg); color: var(--text-color); cursor: pointer; }

		.hw-metrics { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
			gap: 10px; margin-bottom: 20px; }
		.hw-mc { background: var(--fg-color); border-radius: 8px; padding: 14px 16px; }
		.hw-mc-label { font-size: 11px; color: var(--text-muted); text-transform: uppercase;
			letter-spacing: .04em; margin-bottom: 5px; }
		.hw-mc-val { font-size: 22px; font-weight: 600; color: var(--text-color); }
		.hw-mc-sub { font-size: 11px; color: var(--text-muted); margin-top: 2px; }
		.hw-mc-val.ok   { color: var(--green); }
		.hw-mc-val.warn { color: var(--orange); }
		.hw-mc-val.bad  { color: var(--red); }

		.hw-section-title { font-size: 11px; color: var(--text-muted); text-transform: uppercase;
			letter-spacing: .05em; margin-bottom: 10px; font-weight: 500; }

		.hw-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
			gap: 14px; margin-bottom: 20px; }

		.hw-card { background: var(--card-bg); border: 1px solid var(--border-color);
			border-radius: 12px; padding: 16px; cursor: pointer;
			transition: box-shadow .15s, border-color .15s; }
		.hw-card:hover { border-color: var(--primary); box-shadow: 0 2px 10px rgba(0,0,0,.08); }
		.hw-card.hw-selected { border-color: var(--primary); border-width: 2px; }

		.hw-card-header { display: flex; justify-content: space-between;
			align-items: flex-start; margin-bottom: 10px; }
		.hw-card-name { font-size: 14px; font-weight: 600; color: var(--text-color); }
		.hw-card-client { font-size: 12px; color: var(--text-muted); margin-top: 2px; }

		.hw-badge { font-size: 10px; padding: 3px 8px; border-radius: 99px;
			font-weight: 500; white-space: nowrap; }
		.hw-badge-open     { background: #dbeafe; color: #1d4ed8; }
		.hw-badge-complete { background: #dcfce7; color: #15803d; }
		.hw-badge-overdue  { background: #fee2e2; color: #b91c1c; }
		.hw-badge-hold     { background: #fef9c3; color: #92400e; }

		.hw-prog-row { display: flex; align-items: center; gap: 10px; margin-bottom: 10px; }
		.hw-prog-bar { flex: 1; height: 6px; border-radius: 3px;
			background: var(--border-color); overflow: hidden; }
		.hw-prog-fill { height: 100%; border-radius: 3px; transition: width .5s; }
		.hw-prog-pct { font-size: 12px; font-weight: 600; min-width: 32px; text-align: right; }

		.hw-card-stats { display: grid; grid-template-columns: 1fr 1fr 1fr;
			gap: 6px; margin-bottom: 10px; }
		.hw-cs { background: var(--fg-color); border-radius: 6px; padding: 7px 8px; text-align: center; }
		.hw-cs-val { font-size: 13px; font-weight: 600; color: var(--text-color); }
		.hw-cs-lbl { font-size: 10px; color: var(--text-muted); margin-top: 1px; }

		.hw-alert-sm { background: #fef2f2; border: 1px solid #fecaca; border-radius: 6px;
			padding: 5px 10px; margin-top: 6px; font-size: 11px; color: #b91c1c; }

		.hw-detail { background: var(--card-bg); border: 1px solid var(--border-color);
			border-radius: 12px; padding: 20px; margin-top: 10px; }
		.hw-detail-title { font-size: 16px; font-weight: 600; color: var(--text-color);
			margin-bottom: 16px; display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }

		/* ── Modal overlay ── */
		.hw-overlay { position: fixed; inset: 0; background: rgba(0,0,0,.45);
			z-index: 1050; display: flex; align-items: center; justify-content: center;
			padding: 20px; }
		.hw-modal { background: var(--card-bg); border-radius: 14px;
			border: 1px solid var(--border-color); width: 100%; max-width: 720px;
			max-height: 90vh; overflow-y: auto; padding: 24px; position: relative;
			box-shadow: 0 8px 32px rgba(0,0,0,.18); }
		.hw-modal-close { position: absolute; top: 14px; right: 16px;
			font-size: 20px; line-height: 1; background: none; border: none;
			color: var(--text-muted); cursor: pointer; padding: 4px 8px; border-radius: 4px; }
		.hw-modal-close:hover { background: var(--fg-color); color: var(--text-color); }
		.hw-detail-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
			gap: 16px; margin-bottom: 16px; }
		.hw-detail-block { }
		.hw-fin-row { display: flex; justify-content: space-between; padding: 7px 0;
			border-bottom: 1px solid var(--border-color); font-size: 13px; }
		.hw-fin-row:last-child { border: none; }
		.hw-fin-label { color: var(--text-muted); }
		.hw-fin-val { font-weight: 500; color: var(--text-color); }
		.hw-fin-val.ok   { color: var(--green); }
		.hw-fin-val.warn { color: var(--orange); }
		.hw-fin-val.bad  { color: var(--red); }

		.hw-alert-box { background: #fef2f2; border: 1px solid #fecaca; border-radius: 8px;
			padding: 10px 14px; margin-bottom: 14px; font-size: 13px; color: #b91c1c; }

		.hw-mini-stats { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; }

		.hw-mod-row { margin-bottom: 8px; }
		.hw-mod-header { display: flex; justify-content: space-between;
			font-size: 12px; margin-bottom: 3px; color: var(--text-color); }

		.hw-action-btns { display: flex; gap: 8px; flex-wrap: wrap; margin-top: 12px; }
		.hw-btn { font-size: 12px; padding: 6px 14px; border: none; border-radius: 6px;
			cursor: pointer; color: #fff; text-decoration: none; display: inline-block; }
		.hw-btn-primary  { background: var(--primary); }
		.hw-btn-green    { background: #059669; }
		.hw-btn-purple   { background: #7c3aed; }
		.hw-btn-gray     { background: #6b7280; }
		.hw-btn:hover    { opacity: .88; }

		.hw-loading { text-align: center; padding: 3rem; color: var(--text-muted); font-size: 14px; }
		.hw-empty   { text-align: center; padding: 3rem; color: var(--text-muted); font-size: 14px; }

		.hw-tasks { list-style: none; padding: 0; margin: 0; }
		.hw-task { display: flex; align-items: flex-start; gap: 7px; padding: 4px 0;
			font-size: 12px; color: var(--text-muted); border-bottom: 1px solid var(--border-color); }
		.hw-task:last-child { border: none; }
		.hw-task-dot { width: 7px; height: 7px; border-radius: 50%; flex-shrink: 0; margin-top: 3px; }
		.d-done  { background: #16a34a; }
		.d-wip   { background: #d97706; }
		.d-todo  { background: #9ca3af; }
		.hw-d-block { background: #dc2626; }
	`).appendTo('head');

	/* ── Main HTML ─────────────────────────────────────────────────── */
	var currentYear = new Date().getFullYear();
	$(page.main).html(`
		<div class="hw-db">
			<div class="hw-top">
				<div class="hw-page-sub" id="hw-date-label"></div>
				<div class="hw-filters">
					<select class="hw-select" id="hw-filter-year">
						<option value="">Toutes les années</option>
					</select>
					<select class="hw-select" id="hw-filter-status">
						<option value="">Tous les statuts</option>
					</select>
					<select class="hw-select" id="hw-filter-type">
						<option value="">Tous les types</option>
					</select>
				</div>
			</div>
			<div class="hw-metrics" id="hw-metrics">
				<div class="hw-loading">Chargement des projets...</div>
			</div>
			<div class="hw-section-title" id="hw-grid-label">Projets</div>
			<div class="hw-grid" id="hw-grid"></div>
		</div>
	`);

	/* ── Refresh button in page header ─────────────────────────────── */
	page.add_inner_button('Actualiser', function() { hwLoad(); });

	/* ── Global state ──────────────────────────────────────────────── */
	var HW = {
		projects:     [],
		selected:     null,
		tasks:        {},
		invoices:     {},
		filtersLoaded: false,
		hasWorkflow:  false,
		/* Terminal states — never considered late */
		closedStates: ['Terminé', 'Clos', 'Echoué', 'Annulé', 'Completed', 'Cancelled', 'Closed'],
		/* Active states that can be late if end date passed */
		activeStates: ['En Pause', 'En Test', 'Commandé', 'En attente', 'En Attente',  'En Cours']
	};

	/* ── Helpers ───────────────────────────────────────────────────── */
	/* Returns workflow_state if workflow is active and field is set,
	   otherwise falls back to native status */
	function hwEffectiveState(p) {
		if (HW.hasWorkflow && p.workflow_state && p.workflow_state.trim()) {
			return p.workflow_state.trim();
		}
		return p.status || '';
	}

	function hwProgColor(pct) {
		if (pct >= 80) return '#16a34a';
		if (pct >= 50) return '#d97706';
		return '#dc2626';
	}

	function hwBadge(p, isLate) {
		var state = hwEffectiveState(p);
		/* Workflow state → badge style mapping */
		var map = {
			'Etude':                  ['hw-badge-hold',      'Etude'],
			'Commandé':               ['hw-badge-open',      'Commandé'],
			'En Cours':               ['hw-badge-open',      'En Cours'],
			'En Pause':               ['hw-badge-hold',      'En Pause'],
			'En attente':             ['hw-badge-hold',      'En Attente'],
			'En Attente':             ['hw-badge-hold',      'En Attente'],
			'En Test':                ['hw-badge-hold',      'En Test'],
			'Terminé':                ['hw-badge-complete',  'Terminé'],
			'Clos':                   ['hw-badge-complete',  'Clos'],
			'Echoué':                 ['hw-badge-overdue',   'Echoué'],
			'Annulé':                 ['hw-badge-overdue',   'Annulé'],
			/* Native fallbacks */
			'Open':                   ['hw-badge-open',      'En cours'],
			'Completed':              ['hw-badge-complete',  'Terminé'],
			'Cancelled':              ['hw-badge-overdue',   'Annulé'],
		};
		var cfg  = map[state] || ['hw-badge-open', state];
		var html = '<span class="hw-badge ' + cfg[0] + '">' + cfg[1] + '</span>';
		/* Show "En retard" badge in addition to current state */
		if (isLate) {
			html += ' <span class="hw-badge hw-badge-overdue">En retard</span>';
		}
		return html;
	}

	function hwFmt(n) {
		if (!n && n !== 0) return '—';
		return Math.round(n).toLocaleString('fr-DZ') + ' DA';
	}

	function hwDaysLabel(dateStr) {
		if (!dateStr) return '—';
		var diff = Math.round((new Date(dateStr) - new Date()) / 86400000);
		if (diff >= 0) return diff + 'j restants';
		return Math.abs(diff) + 'j retard';
	}

	/* Terminal states — projects in these states are never "late".
	   Populated dynamically in hwLoadFilters from workflow doc_status=1 states.
	   Always includes native ERPNext closed values as baseline. */
	HW.closedStates = ['Terminé', 'Clos', 'Echoué', 'Annulé', 'Completed', 'Cancelled', 'Closed'];

	function hwIsLate(p) {
		var state = hwEffectiveState(p);
		/* Only active states can be late */
		if (HW.activeStates.indexOf(state) === -1) return false;
		return p.expected_end_date && new Date(p.expected_end_date) < new Date();
	}

	function hwMetricCard(label, val, sub, cls) {
		return '<div class="hw-mc">' +
			'<div class="hw-mc-label">' + label + '</div>' +
			'<div class="hw-mc-val ' + (cls||'') + '">' + val + '</div>' +
			(sub ? '<div class="hw-mc-sub">' + sub + '</div>' : '') +
		'</div>';
	}

	function hwMiniStatBox(label, val, color) {
		return '<div class="hw-cs">' +
			'<div class="hw-cs-val" style="color:' + color + '">' + (val||0) + '</div>' +
			'<div class="hw-cs-lbl">' + label + '</div>' +
		'</div>';
	}

	/* ── Load project types and workflow states dynamically ─────── */
	function hwLoadFilters(cb) {
		var done = 0;
		function check() { if (++done === 2) cb(); }

		/* Project types → Project Type doctype */
		frappe.call({
			method: 'frappe.client.get_list',
			args: {
				doctype: 'Project Type',
				fields: ['name'],
				limit: 100,
				order_by: 'name asc'
			},
			callback: function(r) {
				var $sel = $('#hw-filter-type');
        			/* Clear existing options except the first "All types" */
        			$sel.find('option:not(:first)').remove();

        			// FIX: Use r.message instead of taskRows
        			(r.message || []).forEach(function(t) {
            				$sel.append('<option value="' + t.name + '">' + t.name + '</option>');
        			});
       				check();
			},
			error: function() { check(); }
		});

		/* Workflow states → find active workflow on Project, then read its states child table */
		/* Step 1: find active workflow on Project */
		frappe.call({
			method: 'frappe.client.get_list',
			args: {
				doctype: 'Workflow',
				fields: ['name'],
				filters: [
					['document_type', '=', 'Project'],
					['is_active',     '=', 1]
				],
				limit: 1
			},
			callback: function(r) {
				var workflows = r.message || [];
				var $sel = $('#hw-filter-status');
				$sel.find('option:not(:first)').remove();

				/* Native status values always present as base */
				var nativeStates = ['Open', 'Completed', 'Cancelled'];
				var seen = {};

				function populateSelect(extraStates) {
					/* Workflow states first (higher priority), then native */
					var all = extraStates.concat(nativeStates);
					all.forEach(function(val) {
						if (val && !seen[val]) {
							seen[val] = true;
							$sel.append('<option value="' + val + '">' + val + '</option>');
						}
					});
					$sel.append('<option value="__overdue__">En retard (calculé)</option>');
					check();
				}

				if (!workflows.length) {
					/* No active workflow — use only native status values */
					HW.hasWorkflow = false;
					populateSelect([]);
					return;
				}

				HW.hasWorkflow = true;

				/* Step 2: load full Workflow document and read embedded "states" child table */
				frappe.call({
					method: 'frappe.client.get',
					args: {
						doctype: 'Workflow',
						name: workflows[0].name
					},
					callback: function(r2) {
						var doc    = r2.message || {};
						var states = (doc.states || []);

						/* Closed states are hardcoded based on the project workflow definition */

						var $sel = $('#hw-filter-status');
						$sel.find('option:not(:first)').remove();
						var seen = {};
						states.forEach(function(s) {
							var val = s.state;
							if (val && !seen[val]) {
								seen[val] = true;
								$sel.append('<option value="' + val + '">' + val + '</option>');
							}
						});
						$sel.append('<option value="__overdue__">En retard (calculé)</option>');
						check();
					},
					error: function() { populateSelect([]); }
				});
			},
			error: function() {
				/* Full fallback */
				hwLoadStatusFromMeta(check);
			}
		});
	}

	/* Fallback: read Select field options from DocField meta */
	function hwLoadStatusFromMeta(cb) {
		frappe.call({
			method: 'frappe.client.get',
			args: { doctype: 'DocField', filters: { parent: 'Project', fieldname: 'status' } },
			callback: function(r) {
				var $sel = $('#hw-filter-status');
				if (r.message && r.message.options) {
					r.message.options.split('\n').forEach(function(opt) {
						opt = opt.trim();
						if (opt) $sel.append('<option value="' + opt + '">' + opt + '</option>');
					});
				}
				$sel.append('<option value="__overdue__">En retard (calculé)</option>');
				cb();
			},
			error: function() { cb(); }
		});
	}

	/* ── Load projects ─────────────────────────────────────────────── */
	function hwLoad() {
		$('#hw-metrics').html('<div class="hw-loading">Chargement...</div>');
		$('#hw-grid').html('');
		hwCloseModal();
		HW.selected      = null;
		HW.filtersLoaded = false;   /* always reload filter options on refresh */

		if (HW.filtersLoaded) {
			hwFetchProjects();
			return;
		}
		hwLoadFilters(function() {
			HW.filtersLoaded = true;
			hwFetchProjects();
		});
	}

	function hwFetchProjects() {
		frappe.call({
			method: 'frappe.client.get_list',
			args: {
				doctype: 'Project',
				fields: [
					'name', 'project_name', 'status', 'project_type',
					'percent_complete', 'expected_start_date', 'expected_end_date',
					'customer', 'sales_order', 'estimated_costing',
					'total_costing_amount', 'total_purchase_cost',
					'is_active', 'priority', 'notes'
				],
				limit: 100,
				order_by: 'modified desc'
			},
			callback: function(r) {
				HW.projects = r.message || [];
				/* Build year filter options from project dates */
				var years = {};
				HW.projects.forEach(function(p) {
					var d = p.expected_start_date || p.expected_end_date;
					if (d) years[d.substring(0, 4)] = true;
				});
				var $yr = $('#hw-filter-year');
				$yr.find('option:not(:first)').remove();
				Object.keys(years).sort().reverse().forEach(function(y) {
					var sel = (y === String(currentYear)) ? ' selected' : '';
					$yr.append('<option value="' + y + '"' + sel + '>' + y + '</option>');
				});
				hwLoadWorkflowStates(function() {
					hwLoadTasks(function() {
						hwLoadInvoices(function() { hwRender(); });
					});
				});
			}
		});
	}

	/* ── Fetch workflow_state separately — only when workflow is active ─ */
	/* workflow_state is not permitted in get_list on instances without workflow */
	function hwLoadWorkflowStates(cb) {
		if (!HW.hasWorkflow || !HW.projects.length) { cb(); return; }
		var names = HW.projects.map(function(p) { return p.name; });
		frappe.call({
			method: 'frappe.client.get_list',
			args: {
				doctype: 'Project',
				fields: ['name', 'workflow_state'],
				filters: [['name', 'in', names]],
				limit: 500
			},
			callback: function(r) {
				var map = {};
				(r.message || []).forEach(function(row) {
					map[row.name] = row.workflow_state || '';
				});
				HW.projects.forEach(function(p) {
					p.workflow_state = map[p.name] || '';
				});
				cb();
			},
			error: function() {
				/* If still blocked, disable workflow mode silently */
				HW.hasWorkflow = false;
				cb();
			}
		});
	}

	/* ── Load task summary per project ─────────────────────────────── */
	function hwLoadTasks(cb) {
		if (!HW.projects.length) { cb(); return; }
		var names = HW.projects.map(function(p) { return p.name; });
		frappe.call({
			method: 'frappe.client.get_list',
			args: {
				doctype: 'Task',
				fields: ['project', 'status', 'subject'],
				filters: [['project', 'in', names]],
				limit: 0,
                                limit_page_length: 0,
                                limit_start: 0,
        			order_by: 'creation desc'
			},
			callback: function(r) {
				HW.tasks = {};
				var taskRows = r.message || [];
				console.log(taskRows);
				taskRows.forEach(function(t) {
					if (!HW.tasks[t.project]) {
						HW.tasks[t.project] = { done:0, wip:0, todo:0, block:0, total:0, list:[] };
					}
					var g = HW.tasks[t.project];
					g.total++;
					g.list.push(t);
					var s = (t.status || '').toLowerCase();
					if (s === 'completed' || s === 'closed') g.done++;
					else if (s === 'working') g.wip++;
					else if (s === 'overdue' || s === 'cancelled') g.block++;
					else g.todo++;
				});
				cb();
			},
			error: function() { cb(); }
		});
	}

	/* ── Load invoices → compute actual collected amount ───────────── */
	/*
	 *  Actual collected = SUM(grand_total - outstanding_amount) on validated
	 *  Sales Invoices (docstatus=1) linked to the project.
	 *  outstanding_amount = 0  → invoice fully paid
	 *  outstanding_amount > 0  → partially or not yet paid
	 */
	function hwLoadInvoices(cb) {
		if (!HW.projects.length) { cb(); return; }
		var names = HW.projects.map(function(p) { return p.name; });
		frappe.call({
			method: 'frappe.client.get_list',
			args: {
				doctype: 'Sales Invoice',
				fields: ['project', 'grand_total', 'outstanding_amount', 'status', 'name'],
				filters: [
					['project', 'in', names],
					['docstatus', '=', 1]
				],
				limit: 500
			},
			callback: function(r) {
				HW.invoices = {};
				(r.message || []).forEach(function(inv) {
					if (!HW.invoices[inv.project]) {
						HW.invoices[inv.project] = {
							total_facture:  0,
							total_encaisse: 0,
							total_restant:  0,
							count:          0
						};
					}
					var g   = HW.invoices[inv.project];
					var enc = (inv.grand_total || 0) - (inv.outstanding_amount || 0);
					g.total_facture  += (inv.grand_total || 0);
					g.total_encaisse += enc;
					g.total_restant  += (inv.outstanding_amount || 0);
					g.count++;
				});
				cb();
			},
			error: function() { cb(); }
		});
	}


	function hwRender() {
		var fStatus = $('#hw-filter-status').val();
		var fType   = $('#hw-filter-type').val();
		var fYear   = $('#hw-filter-year').val();

		var list = HW.projects.filter(function(p) {
			/* Year filter — matches expected_start_date OR expected_end_date */
			if (fYear) {
				var startY = p.expected_start_date ? p.expected_start_date.substring(0, 4) : '';
				var endY   = p.expected_end_date   ? p.expected_end_date.substring(0, 4)   : '';
				if (startY !== fYear && endY !== fYear) return false;
			}
			/* Status / workflow state filter */
			var state = hwEffectiveState(p);
			if (fStatus === '__overdue__') return hwIsLate(p);
			if (fStatus && state !== fStatus) return false;
			/* Type filter */
			if (fType) {
				var pType = (p.project_type || '').trim().toLowerCase();
				if (pType !== fType.trim().toLowerCase()) return false;
			}
			return true;
		});

		/* Date label */
		$('#hw-date-label').text(
			'Mis à jour le ' + frappe.datetime.str_to_user(frappe.datetime.now_date())
		);

		/* Grid label — show active filters context */
		var labelParts = [];
		if (fYear)   labelParts.push(fYear);
		if (fStatus && fStatus !== '__overdue__') labelParts.push(fStatus);
		if (fStatus === '__overdue__') labelParts.push('En retard');
		if (fType)   labelParts.push(fType);
		$('#hw-grid-label').text(
			'Projets' + (labelParts.length ? ' — ' + labelParts.join(' · ') : '') +
			' (' + list.length + ')'
		);

		/* Metrics computed from filtered list */
		var active = list.filter(function(p){
			return HW.activeStates.indexOf(hwEffectiveState(p)) !== -1;
		}).length;
		var late   = list.filter(hwIsLate).length;
		var avgPct = list.length
			? Math.round(list.reduce(function(a,p){ return a+(p.percent_complete||0); },0) / list.length)
			: 0;
		var totalFact = list.reduce(function(a,p){
			return a + ((HW.invoices[p.name] || {}).total_facture || 0);
		}, 0);
		var totalEnc = list.reduce(function(a,p){
			return a + ((HW.invoices[p.name] || {}).total_encaisse || 0);
		}, 0);
		var totalDevis = list.reduce(function(a,p){
			return a + (p.estimated_costing || 0);
		}, 0);
		var encPct = totalFact ? Math.round(totalEnc / totalFact * 100) : 0;

		$('#hw-metrics').html(
			hwMetricCard('En cours',          active,            '',                       active>0?'ok':'') +
			hwMetricCard('En retard',         late,              '',                       late>0?'bad':'ok') +
			hwMetricCard('Avancement moyen',  avgPct+'%',        list.length+' projets',   avgPct>=70?'ok':avgPct>=40?'warn':'bad') +
			hwMetricCard('Coût estimé total', hwFmt(totalDevis), 'total devis signés',     '') +
			hwMetricCard('Total facturé',     hwFmt(totalFact),  'sélection',              '') +
			hwMetricCard('Encaissé réel',     hwFmt(totalEnc),   encPct+'% du facturé',    encPct>=50?'ok':'warn')
		);

		/* Project cards */
		if (!list.length) {
			$('#hw-grid').html('<div class="hw-empty">Aucun projet trouvé.</div>');
			return;
		}

		$('#hw-grid').html(list.map(hwProjectCard).join(''));

		/* Card click event */
		$('#hw-grid').find('.hw-card').on('click', function() {
			hwSelectProject($(this).data('name'));
		});
	}

	/* ── Project card ──────────────────────────────────────────────── */
	function hwProjectCard(p) {
		var pct    = Math.round(p.percent_complete || 0);
		var color  = hwProgColor(pct);
		var isLate = hwIsLate(p);
		var t      = HW.tasks[p.name] || { done:0, wip:0, block:0, todo:0, total:0 };
		var inv    = HW.invoices[p.name] || { total_facture:0, total_encaisse:0, total_restant:0, count:0 };
		var encPct = inv.total_facture ? Math.round(inv.total_encaisse / inv.total_facture * 100) : 0;
		var days   = hwDaysLabel(p.expected_end_date);

		return '<div class="hw-card' + (HW.selected===p.name?' hw-selected':'') + '" data-name="' + p.name + '">' +
			'<div class="hw-card-header">' +
				'<div>' +
					'<div class="hw-card-name">' + p.project_name + '</div>' +
					'<div class="hw-card-client">' + (p.customer||'—') + '</div>' +
				'</div>' +
				hwBadge(p, isLate) +
			'</div>' +
			'<div class="hw-prog-row">' +
				'<div class="hw-prog-bar"><div class="hw-prog-fill" style="width:'+pct+'%;background:'+color+'"></div></div>' +
				'<div class="hw-prog-pct" style="color:'+color+'">'+pct+'%</div>' +
			'</div>' +
			'<div class="hw-card-stats">' +
				'<div class="hw-cs"><div class="hw-cs-val">'+(t.total||'—')+'</div><div class="hw-cs-lbl">Tâches</div></div>' +
				'<div class="hw-cs"><div class="hw-cs-val '+(encPct>=60?'ok':'warn')+'">'+encPct+'%</div><div class="hw-cs-lbl">Encaissé</div></div>' +
				'<div class="hw-cs"><div class="hw-cs-val '+(isLate?'bad':'')+'">'+days+'</div><div class="hw-cs-lbl">Délai</div></div>' +
			'</div>' +
			(isLate ? '<div class="hw-alert-sm">Délai dépassé — action requise</div>' : '') +
		'</div>';
	}

	/* ── Select project → open modal ────────────────────────────────── */
	function hwSelectProject(name) {
		var p = HW.projects.find(function(x) { return x.name === name; });
		if (!p) return;

		/* Remove any existing overlay */
		$('#hw-overlay').remove();

		/* Build overlay */
		var $overlay = $('<div id="hw-overlay" class="hw-overlay"></div>');
		var $modal   = $('<div class="hw-modal"></div>');
		var $close   = $('<button class="hw-modal-close" title="Close">&times;</button>');

		$modal.append($close).append(hwDetailPanel(p));
		$overlay.append($modal);
		$('body').append($overlay);

		/* Bind action buttons */
		$modal.find('.hw-btn-open').on('click', function() {
			frappe.set_route('Form', 'Project', p.name);
			hwCloseModal();
		});
		$modal.find('.hw-btn-tasks').on('click', function() {
			frappe.set_route('List', 'Task', { project: p.name });
			hwCloseModal();
		});
		$modal.find('.hw-btn-inv').on('click', function() {
			frappe.set_route('List', 'Sales Invoice', { project: p.name });
			hwCloseModal();
		});
		$modal.find('.hw-btn-ts').on('click', function() {
			frappe.set_route('List', 'Timesheet', { project: p.name });
			hwCloseModal();
		});

		/* Close on X button */
		$close.on('click', hwCloseModal);

		/* Close on overlay backdrop click */
		$overlay.on('click', function(e) {
			if ($(e.target).is('#hw-overlay')) hwCloseModal();
		});

		/* Close on Escape key */
		$(document).on('keydown.hwmodal', function(e) {
			if (e.key === 'Escape') hwCloseModal();
		});
	}

	function hwCloseModal() {
		$('#hw-overlay').remove();
		$(document).off('keydown.hwmodal');
	}

	/* ── Detail panel ──────────────────────────────────────────────── */
	function hwDetailPanel(p) {
		var pct    = Math.round(p.percent_complete || 0);
		var color  = hwProgColor(pct);
		var devis  = p.estimated_costing || 0;
		var inv    = HW.invoices[p.name] || { total_facture:0, total_encaisse:0, total_restant:0, count:0 };
		var nonFact= devis - inv.total_facture;
		var t      = HW.tasks[p.name] || { done:0, wip:0, block:0, todo:0, total:0, list:[] };
		var isLate = hwIsLate(p);

		/* Recent tasks */
		var recentTasks = (t.list || []).slice(0, 5).map(function(task) {
			var s = (task.status||'').toLowerCase();
			var dot = s==='completed'||s==='closed' ? 'd-done'
					: s==='working'                 ? 'd-wip'
					: s==='overdue'||s==='cancelled'? 'hw-d-block'
					: 'd-todo';
			return '<li class="hw-task"><span class="hw-task-dot ' + dot + '"></span>' + (task.subject||'Tâche') + '</li>';
		}).join('');

		return '<div class="hw-detail">' +
			'<div class="hw-detail-title">' +
				p.project_name +
				'<button class="hw-btn hw-btn-primary hw-btn-open">Ouvrir le projet</button>' +
			'</div>' +

			(isLate ? '<div class="hw-alert-box">Ce projet a dépassé sa date de fin prévue. Une action immédiate est requise.</div>' : '') +

			'<div class="hw-detail-grid">' +

				/* Progress block */
				'<div class="hw-detail-block">' +
					'<div class="hw-section-title">Avancement global</div>' +
					'<div class="hw-prog-row" style="margin-bottom:12px">' +
						'<div class="hw-prog-bar" style="height:10px">' +
							'<div class="hw-prog-fill" style="width:'+pct+'%;background:'+color+'"></div>' +
						'</div>' +
						'<div class="hw-prog-pct" style="font-size:16px;color:'+color+'">'+pct+'%</div>' +
					'</div>' +
					'<div class="hw-mini-stats">' +
						hwMiniStatBox('Terminées', t.done,  '#16a34a') +
						hwMiniStatBox('En cours',  t.wip,   '#d97706') +
						hwMiniStatBox('Bloquées',  t.block, '#dc2626') +
						hwMiniStatBox('À faire',   t.todo,  '#9ca3af') +
					'</div>' +
				'</div>' +

				/* Finance block */
				'<div class="hw-detail-block">' +
					'<div class="hw-section-title">Situation financière</div>' +
					'<div class="hw-fin-row"><span class="hw-fin-label">Statut</span><span class="hw-fin-val">' + hwEffectiveState(p) + (p.workflow_state ? ' <span style="font-size:10px;color:var(--text-muted)">(workflow)</span>' : ' <span style="font-size:10px;color:var(--text-muted)">(natif)</span>') + '</span></div>' +
					'<div class="hw-fin-row"><span class="hw-fin-label">Coût estimé (Devis)</span><span class="hw-fin-val">'+hwFmt(devis)+'</span></div>' +
					'<div class="hw-fin-row"><span class="hw-fin-label">Total facturé</span><span class="hw-fin-val '+(inv.total_facture>0?'ok':'warn')+'">'+hwFmt(inv.total_facture)+' ('+inv.count+' facture'+(inv.count>1?'s':'')+')</span></div>' +
					'<div class="hw-fin-row"><span class="hw-fin-label">Encaissé réel</span><span class="hw-fin-val ok">'+hwFmt(inv.total_encaisse)+'</span></div>' +
					'<div class="hw-fin-row"><span class="hw-fin-label">En attente paiement</span><span class="hw-fin-val '+(inv.total_restant>0?'warn':'ok')+'">'+hwFmt(inv.total_restant)+'</span></div>' +
					'<div class="hw-fin-row"><span class="hw-fin-label">Non encore facturé</span><span class="hw-fin-val '+(nonFact>0?'bad':'ok')+'">'+hwFmt(nonFact>0?nonFact:0)+'</span></div>' +
					'<div class="hw-fin-row"><span class="hw-fin-label">Date fin prévue</span><span class="hw-fin-val '+(isLate?'bad':'')+'">'+( p.expected_end_date||'—')+'</span></div>' +
				'</div>' +

				/* Recent tasks block */
				'<div class="hw-detail-block">' +
					'<div class="hw-section-title">Tâches récentes</div>' +
					(recentTasks ? '<ul class="hw-tasks">' + recentTasks + '</ul>' : '<div style="font-size:12px;color:var(--text-muted)">Aucune tâche trouvée.</div>') +
				'</div>' +

			'</div>' +

			'<div class="hw-action-btns">' +
				'<button class="hw-btn hw-btn-primary hw-btn-open">Ouvrir projet</button>' +
				'<button class="hw-btn hw-btn-gray hw-btn-tasks">Voir les tâches</button>' +
				'<button class="hw-btn hw-btn-green hw-btn-inv">Factures</button>' +
				'<button class="hw-btn hw-btn-purple hw-btn-ts">Timesheets</button>' +
			'</div>' +

		'</div>';
	}

	/* ── Filter change handlers ────────────────────────────────────── */
	$(page.main).on('change', '#hw-filter-status, #hw-filter-type, #hw-filter-year', function() {
		hwCloseModal();
		hwRender();
	});

	/* ── Init ───────────────────────────────────────────────────────── */
	hwLoad();
};
