# Graph Report - study  (2026-12-12)

## Corpus Check
- 294 files · ~170,117 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 4 file(s) not represented in the graph (top: (none) 4)

## Summary
- 826 nodes · 1458 edges · 74 communities (28 shown, 46 thin omitted)
- Extraction: 95% EXTRACTED · 5% INFERRED · 0% AMBIGUOUS · INFERRED: 68 edges (avg confidence: 0.86)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- React UI & Split-View Components
- Next.js Static Routes & Pages
- Content Loader, Validator & Tests
- SDLC QA, Release & Issue Skills
- SDLC Architecture & Coordinator Skills
- Judge Result Comparators
- Package & Tooling Dependencies
- Python Core, File I/O & NumPy Concepts
- DuckDB-Wasm SQL Judge Worker
- SQL Relational Keys, Joins & Subqueries
- Pandas Reference Solutions
- tsconfig.json
- templates/feature-request.yml
- JudgeWorkerManager
- VerdictPanelProps
- py-m4-p3-html-table-to-dicts.py
- ci.yml
- ISSUE_TEMPLATE/feature-request.yml
- bug-report.yml
- dependencies
- WorkerLike
- problem-judge.spec.ts
- scripts
- LEGB Variable Resolution Rule
- py-m1-p2-pass-rate.py
- NumPy Reference Solutions
- Markdown Rendering Pipeline
- SQL Worker Test Harness
- OOP Rolling Stats Reference
- System Architecture & Quality Gates
- Worker Test Fake Harness
- Static Build Server (serve-out)
- OOP DatasetRecord Reference
- Python Functions & Comprehensions
- JSON-to-CSV MEMFS Reference
- SQL Grouping & ROLLUP Concepts
- Python Date-Diff Reference
- OOP Basics & Input Validation
- Pandas DataFrame Cleaning & Grading
- aggregate_metrics
- Regular Expressions (Regex) and Log Text Extract
- Compiled Regex with Named Capture Groups
- Text, CSV, and JSON File I/O with Context Manage
- Set Membership (.isin) and String Normalization 
- SQL Dialect Differences (DuckDB vs MySQL vs T-SQ
- DuckDB-Wasm Browser SQL Grader
- SQL Filtering (WHERE), NULL Handling, and Sortin
- DDL Statement Restriction in mutation_check
- Bro Code Video Timestamp Index & Cutoff Guard
- Static Content & IndexedDB Storage Schemas
- Exception Handling (try/except) and Datetime
- Encapsulation, Inheritance, and Composition in C
- Static HTML Parsing and Web Data Extraction with
- NumPy ndarray, Vectorization, and NaN-Safe Descr
- NumPy Broadcasting, Boolean Masking, and IQR Out
- NaN-Safe Descriptive Statistics and Pearson Corr
- DataFrame Querying with loc, iloc, and Multi-Con
- Missing Data (NaN/NaT), Dirty Type Coercion, and
- Data Aggregation with groupby, Named Aggregation
- Combining Tables with merge, join, concat, and U
- End-to-End EDA Pipeline and Cohort Retention Ana
- Safe Data Mutation with UPDATE and DELETE
- Data Integrity Constraints: NOT NULL, UNIQUE, CH
- SELF JOIN Hierarchical Comparison
- Virtual Views (CREATE VIEW)

## God Nodes (most connected - your core abstractions)
1. `loadTrack()` - 24 edges
2. `loadProblem()` - 21 edges
3. `JudgeWorkerManager` - 19 edges
4. `vitest` - 17 edges
5. `loadLesson()` - 16 edges
6. `compilerOptions` - 16 edges
7. `ProblemSplitView()` - 15 edges
8. `runPythonJudgeRequest()` - 14 edges
9. `LessonWorkspaceClient()` - 13 edges
10. `validateAllContent()` - 13 edges

## Surprising Connections (you probably didn't know these)
- `FakeWorker` --implements--> `WorkerLike`  [EXTRACTED]
  tests/judge/sql-worker.test.ts → src/lib/judge/worker-manager.ts
- `GitHub Pull Request Template` --references--> `Mandatory Pre-Commit Verification Commands`  [INFERRED]
  .github/pull_request_template.md → AGENTS.md
- `GitHub Pull Request Template` --references--> `SKILLS.md SDLC Guide`  [EXTRACTED]
  .github/pull_request_template.md → SKILLS.md
- `Lesson py-m1-l1: Variables, Data Types & Operators` --conceptually_related_to--> `Python & SQL Curriculum Roadmap (P1-P7, S1-S6)`  [INFERRED]
  content/lessons/python/py-m1-l1-variables-types.md → README.md
- `Phase 2 Implementation Plan (Curriculum & Problem Bank)` --references--> `Orphan Foreign Keys Detection (LEFT JOIN IS NULL)`  [INFERRED]
  docs/superpowers/plans/2026-12-10-phase2-curriculum-and-problems.md → content/lessons/sql/sql-m2-l2-keys-relationships.md

## Import Cycles
- None detected.

## Hyperedges (group relationships)
- **End-to-End Iterative Waterfall Delivery Lifecycle** — agents_skills_open_sdlc_skills_coordinator_status_skill, agents_skills_open_sdlc_skills_product_define_skill, agents_skills_open_sdlc_skills_architect_design_skill, agents_skills_open_sdlc_skills_pm_sprint_delivery_skill, agents_skills_open_sdlc_skills_engineer_implement_skill, agents_skills_open_sdlc_skills_merge_steward_skill, agents_skills_open_sdlc_skills_devops_deploy_skill, agents_skills_open_sdlc_skills_qa_e2e_test_skill [EXTRACTED 1.00]
- **Post-Deploy Batched Verification Lifecycle** — agents_skills_open_sdlc_skills_shared_verification_release_ticket, agents_skills_open_sdlc_skills_pm_sprint_delivery_skill, agents_skills_open_sdlc_skills_engineer_implement_skill, agents_skills_open_sdlc_skills_merge_steward_skill, agents_skills_open_sdlc_skills_devops_deploy_skill, agents_skills_open_sdlc_skills_qa_e2e_test_skill [EXTRACTED 1.00]
- **Containarium Execution, Runtime & Tracker Boundary** — agents_skills_open_sdlc_skills_shared_tracker_containarium_backend, agents_skills_open_sdlc_skills_shared_runtime_box_launcher, agents_skills_open_sdlc_skills_devops_containarium_env_skill, agents_skills_open_sdlc_skills_devops_deploy_skill, agents_skills_open_sdlc_skills_docs_containarium_bot_boundary_policy [EXTRACTED 1.00]
- **Post-Release Verification Lifecycle** — _agents_skills_open_sdlc_skills_team_sprint_cycle_team_sprint_cycle, _agents_skills_open_sdlc_skills_release_cut_release_cut, _agents_skills_open_sdlc_skills_release_verify_release_verify, _agents_skills_open_sdlc_skills_qa_sprint_verify_qa_sprint_verify, _agents_skills_open_sdlc_skills_qa_issue_report_qa_issue_report, _agents_skills_open_sdlc_skills_release_verify_release_verification_ticket [EXTRACTED 1.00]
- **Hoc_Hanh Engineering & Verification Contract** — agents_agents_md, skills_skills_md, _github_pull_request_template_pr_template, readme_hoc_hanh_readme [EXTRACTED 1.00]
- **Python Foundations Lessons (P1-P2)** — content_lessons_python_py_m1_l1_variables_types_lesson, content_lessons_python_py_m1_l2_conditionals_strings_lesson, content_lessons_python_py_m1_l3_loops_lesson, content_lessons_python_py_m2_l1_collections_lesson, content_lessons_python_py_m2_l2_dicts_lesson [INFERRED 0.95]
- **NumPy NaN-Safe Statistics and Outlier Filtering Pipeline** — content_lessons_python_py_m5_l1_numpy_arrays_stats_nan_safe_functions, content_lessons_python_py_m5_l1_numpy_arrays_stats_zscore_outlier_filter, content_lessons_python_py_m5_l2_broadcasting_masking_boolean_masking_iqr, content_lessons_python_py_m5_l3_descriptive_stats_corr_axis_aggregation, content_lessons_python_py_m5_l3_descriptive_stats_corr_pairwise_pearson [INFERRED 0.85]
- **Pandas Data Cleaning, Imputation, Aggregation, Merge, and Cohort EDA Workflow** — content_lessons_python_py_m6_l1_pandas_cleaning_clean_sample, content_lessons_python_py_m6_l2_indexing_filtering_loc_vs_iloc, content_lessons_python_py_m6_l3_missing_types_sorting_group_median_imputation, content_lessons_python_py_m7_l1_groupby_agg_pivot_split_apply_combine, content_lessons_python_py_m7_l2_merge_join_concat_pd_merge_unmatched_audit, content_lessons_python_py_m7_l3_eda_capstone_workflow_cohort_retention_pipeline [INFERRED 0.95]
- **SQL Three-Valued NULL Handling Across Filtering, Mutation, and Integrity Audit** — content_lessons_sql_sql_m1_l2_filtering_sorting_three_valued_null_logic, content_lessons_sql_sql_m1_l3_crud_mutations_safe_update_delete, content_lessons_sql_sql_m2_l1_constraints_integrity_data_quality_audit [EXTRACTED 1.00]
- **SQL NULL-Safe Query & Division Patterns** — content_lessons_sql_sql_m2_l2_keys_relationships_orphan_foreign_keys_detection, content_lessons_sql_sql_m3_l1_inner_left_right_joins_anti_join_not_in_null_trap, content_lessons_sql_sql_m3_l3_subqueries_views_subquery_forms, content_lessons_sql_sql_m4_l2_nulls_duplicates_cleaning_coalesce_nullif_dedup, content_lessons_sql_sql_m5_l3_cte_cleaning_funnel_cte_cleaning_conversion_funnel, content_lessons_sql_sql_m6_l3_lag_lead_running_totals_lag_lead_mom_growth [INFERRED 0.85]
- **Analytical SQL CTE + Window Functions Stack (S5-S6)** — content_lessons_sql_sql_m5_l1_cte_basics_cte_with_clause, content_lessons_sql_sql_m5_l2_chained_ctes_chained_cte_three_layer_pattern, content_lessons_sql_sql_m5_l3_cte_cleaning_funnel_cte_cleaning_conversion_funnel, content_lessons_sql_sql_m6_l1_window_ranking_ranking_window_functions, content_lessons_sql_sql_m6_l1_window_ranking_cte_top_n_per_group, content_lessons_sql_sql_m6_l2_window_partitions_frames_rows_vs_range_window_frame, content_lessons_sql_sql_m6_l3_lag_lead_running_totals_pareto_running_total [EXTRACTED 1.00]
- **Hoc_Hanh Design Spec, Phase Plans & Usage Docs** — docs_superpowers_specs_2026_12_10_python_sql_study_site_design_design_spec, docs_superpowers_plans_2026_12_10_phase1_platform_and_judge_phase1_plan, docs_superpowers_plans_2026_12_10_phase2_curriculum_and_problems_phase2_plan, docs_usage_hoc_hanh_usage_guide [EXTRACTED 1.00]

## Communities (74 total, 46 thin omitted)

### Community 0 - "React UI & Split-View Components"
Cohesion: 0.06
Nodes (68): react, metadata, RootLayout(), BackupModal(), handleExport(), handleImport(), BackupModalProps, formatImportError() (+60 more)

### Community 1 - "Next.js Static Routes & Pages"
Cohesion: 0.06
Nodes (50): nextConfig, next, HomePage(), dynamicParams, isTrackId(), DashboardClient(), DashboardClientProps, getTrackIds() (+42 more)

### Community 2 - "Content Loader, Validator & Tests"
Cohesion: 0.09
Nodes (46): vitest, dynamicParams, generateStaticParams(), isTrackId(), LessonWorkspacePage(), TrackRoadmapPage(), dynamicParams, generateStaticParams() (+38 more)

### Community 3 - "SDLC QA, Release & Issue Skills"
Cohesion: 0.06
Nodes (36): Live Browser Verification Before Filing, QA: Issue Report Skill, Durable Verification Evidence Capture, QA: Sprint Verify Skill, Mutation Failure Proof, QA: Unit Test Skill, QA: PR Verify Skill, Test Soundness Check (+28 more)

### Community 4 - "SDLC Architecture & Coordinator Skills"
Cohesion: 0.07
Nodes (22): /architect-design Skill, Real-Repository Skill Testing Requirement, /coordinator-status Skill, /coordinator-sync Portfolio Skill, /devops-containarium-env Skill, /devops-deploy Skill, Non-Containarium Fallback Matrix, /engineer-implement Skill (+14 more)

### Community 5 - "Judge Result Comparators"
Cohesion: 0.09
Nodes (31): close(), cmpRows(), compareStdout(), compareStructuredResult(), compareTableResult(), diff(), isDF(), isMissing() (+23 more)

### Community 6 - "Package & Tooling Dependencies"
Cohesion: 0.08
Nodes (34): devDependencies, fake-indexeddb@6.2.9, jsdom@31.1.0, postcss@8.5.34, tailwindcss@4.3.5, @tailwindcss/postcss@4.3.5, @testing-library/jest-dom@8.0.0, @testing-library/react@16.3.3 (+26 more)

### Community 7 - "Python Core, File I/O & NumPy Concepts"
Cohesion: 0.08
Nodes (22): datetime.strptime and timedelta, parse_iso_date, JSON-to-CSV Conversion via csv.DictWriter and io.StringIO, NaN-Safe NumPy Functions (nanmean, nanstd, isnan), NumPy ndarray and Vectorization, Z-Score Normalization and Outlier Filtering, Boolean Masking and IQR Outlier Filtering, NumPy Broadcasting for Pairwise Euclidean Distance Matrix (+14 more)

### Community 8 - "DuckDB-Wasm SQL Judge Worker"
Cohesion: 0.11
Nodes (17): WorkerInMessage, WorkerOutMessage, ArrowColumnLike, ArrowFieldLike, ArrowTableLike, bigintEpochToTimestampIso(), cloneTable(), extractArrowTable() (+9 more)

### Community 9 - "SQL Relational Keys, Joins & Subqueries"
Cohesion: 0.09
Nodes (17): FOREIGN KEY & Referential Integrity, PRIMARY KEY (Surrogate & Composite Key), ON DELETE Policies (RESTRICT, SET NULL, CASCADE), INNER JOIN, LEFT JOIN & RIGHT JOIN, Scalar, Derived Table & Correlated EXISTS Subqueries, COALESCE, NULLIF & Customer Deduplication, NULL Semantics in COUNT(*) vs COUNT(col) & AVG, String & Date Normalization (TRIM, REGEXP_REPLACE, DATE_TRUNC, TRY_CAST) (+9 more)

### Community 10 - "Pandas Reference Solutions"
Cohesion: 0.11
Nodes (8): clean_orders(), impute_category_median(), dedup_latest_event(), filter_anomaly_txns(), summarize_segments(), monthly_category_pivot(), audit_unmatched_orders(), compute_cohort_retention()

### Community 11 - "tsconfig.json"
Cohesion: 0.11
Nodes (18): compilerOptions, allowJs, esModuleInterop, incremental, isolatedModules, jsx, lib, module (+10 more)

### Community 12 - "templates/feature-request.yml"
Cohesion: 0.11
Nodes (17): description, label, options, placeholder, value, body, attributes, id (+9 more)

### Community 13 - "JudgeWorkerManager"
Cohesion: 0.21
Nodes (3): JudgeWorkerManager, onError(), onMessage()

### Community 14 - "VerdictPanelProps"
Cohesion: 0.18
Nodes (11): VerdictPanelProps, PythonJudgeEvent, ActiveRun, JudgeTrack, ManagedWorker, PendingPreload, WorkerFactory, JudgeRequest (+3 more)

### Community 15 - "py-m4-p3-html-table-to-dicts.py"
Cohesion: 0.14
Nodes (4): _FirstTableParser, parse_html_table(), extract_valid_links(), _LinkExtractor

### Community 16 - "ci.yml"
Cohesion: 0.12
Nodes (15): jobs, verify, name, on, pull_request, push, branches, branches (+7 more)

### Community 17 - "ISSUE_TEMPLATE/feature-request.yml"
Cohesion: 0.14
Nodes (13): label, options, placeholder, body, attributes, id, type, validations (+5 more)

### Community 18 - "bug-report.yml"
Cohesion: 0.15
Nodes (12): label, placeholder, body, attributes, id, type, validations, description (+4 more)

### Community 19 - "dependencies"
Cohesion: 0.15
Nodes (13): dependencies, @duckdb/duckdb-wasm@1.33.1-dev57.0, idb@8.0.4, @monaco-editor/react@4.7.0, next@15.5.29, pyodide@314.0.8, react@19.3.1, react-dom@19.3.1 (+5 more)

### Community 21 - "problem-judge.spec.ts"
Cohesion: 0.20
Nodes (6): OUT_DIR, ROOT_DIR, SOLUTIONS_DIR, walkFiles(), @playwright/test@1.65.2, @playwright/test

### Community 22 - "scripts"
Cohesion: 0.20
Nodes (10): scripts, build, dev, e2e, test, test:bundle, test:e2e, validate:all (+2 more)

### Community 23 - "LEGB Variable Resolution Rule"
Cohesion: 0.22
Nodes (6): LEGB Variable Resolution Rule, Comprehensions, LEGB Scope, and Standard Library Modules, Internal State Encapsulation (_buffer convention), RollingStatsTracker, Event-Driven HTMLParser Subclassing, LinkCollector

### Community 25 - "NumPy Reference Solutions"
Cohesion: 0.33
Nodes (4): zscore_filter(), filter_iqr_inliers(), pairwise_euclidean(), feature_corr_summary()

### Community 26 - "Markdown Rendering Pipeline"
Cohesion: 0.22
Nodes (8): react-markdown@10.1.0, rehype-highlight@7.0.2, remark-gfm@4.0.1, react-markdown, rehype-highlight, remark-gfm, MarkdownArticleProps, markdownComponents

### Community 27 - "SQL Worker Test Harness"
Cohesion: 0.25
Nodes (6): SCHEMA_RESET_SQL, SqlWorkerOutbound, makeArrowTable(), query(), selectProblem, updatePricesProblem

### Community 31 - "Static Build Server (serve-out)"
Cohesion: 0.33
Nodes (5): MIME_TYPES, OUT_DIR, PORT, resolveFile(), server

### Community 33 - "Python Functions & Comprehensions"
Cohesion: 0.40
Nodes (4): Anonymous lambda Functions, Python Functions, Default Arguments, *args, **kwargs, and lambda, List, Dict, and Set Comprehensions, Instance Attributes vs Class Attributes

## Knowledge Gaps
- **71 isolated node(s):** `Issue Size Labels (size:S/M/L/XL)`, `Containarium Disposable Box Launcher`, `Non-Containarium Fallback Matrix`, `/qa-integration-test Skill`, `Live Browser Verification Before Filing` (+66 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 332 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **46 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `vitest` connect `Content Loader, Validator & Tests` to `React UI & Split-View Components`, `Next.js Static Routes & Pages`, `Judge Result Comparators`, `Package & Tooling Dependencies`, `VerdictPanelProps`, `SQL Worker Test Harness`?**
  _High betweenness centrality (0.048) - this node is a cross-community bridge._
- **What connects `Issue Size Labels (size:S/M/L/XL)`, `Containarium Disposable Box Launcher`, `Non-Containarium Fallback Matrix` to the rest of the system?**
  _71 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `React UI & Split-View Components` be split into smaller, more focused modules?**
  _Cohesion score 0.058549931600547195 - nodes in this community are weakly interconnected._
- **Why does `react` connect `React UI & Split-View Components` to `Next.js Static Routes & Pages`, `dependencies`, `Package & Tooling Dependencies`?**
  _High betweenness centrality (0.014) - this node is a cross-community bridge._
- **Should `Next.js Static Routes & Pages` be split into smaller, more focused modules?**
  _Cohesion score 0.06057692307692308 - nodes in this community are weakly interconnected._
- **Why does `JudgeWorkerManager` connect `JudgeWorkerManager` to `React UI & Split-View Components`, `SQL Worker Test Harness`, `VerdictPanelProps`?**
  _High betweenness centrality (0.012) - this node is a cross-community bridge._
- **Should `Content Loader, Validator & Tests` be split into smaller, more focused modules?**
  _Cohesion score 0.0873015873015873 - nodes in this community are weakly interconnected._