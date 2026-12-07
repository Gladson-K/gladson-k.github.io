import fs from 'node:fs/promises';
import path from 'node:path';
const dir = path.join(process.cwd(),'src/content/projects');
const items = [
  {
    slug: "gladson-k-github-io",
    repo: "Gladson-K/gladson-k.github.io",
    title: "Engineering Observatory Portfolio",
    tagline: "A living portfolio that auto-syncs starred GitHub projects into an interactive observatory with demos and contribution paths.",
    domain: "Products & Interaction",
    scope: [
      "Aggregates all starred GitHub repositories and keeps the portfolio updated as new stars are added.",
      "Presents each project with scope, use cases, demo media, run commands, and direct contribution links.",
      "Provides a unique constellation-style GUI with searchable grid/table views for fast access."
    ],
    useCases: ["Showcase engineering work to collaborators and recruiters.", "Discover any project quickly and jump to code, issues, or demos.", "Onboard contributors with clear fork/PR paths and runnable commands."],
    stack: ["HTML","TypeScript","React","Vite","GitHub API","Docker"],
    demo: { type: "web", label: "Live portfolio", command: "docker compose up --build", url: "https://gladson-k.github.io/", note: "Static site. Docker serves the production build via nginx on localhost:8080." },
    contribute: { goodFirst: "https://github.com/Gladson-K/gladson-k.github.io/issues", guide: "https://github.com/Gladson-K/gladson-k.github.io/blob/main/CONTRIBUTING.md" },
    safetyTier: "standard",
    featured: true
  },
  {
    slug:"vibrasense",
    repo:"Gladson-K/vibrasense",
    title:"VibraSense",
    tagline:"Advisory machine-health monitoring kit for small industry with telemetry, dashboard, and safe model artefacts.",
    domain:"Embedded & Edge",
    scope:[
      "Collects vibration/temperature telemetry from nodes and streams it through MQTT to a Flask gateway and dashboard.",
      "Stores readings in SQLite and applies statistical baselines plus safe JSON model artefacts for anomaly indication.",
      "Supports seeded-fault replay, Docker-based local testing, and firmware build checks for ESP-style nodes."
    ],
    useCases:["Monitor pumps, mills, and motors for early vibration anomalies.", "Replay seeded faults to validate alert behavior before field deployment.", "Prototype an edge-to-dashboard industrial sensing pipeline."],
    stack:["Python","Flask","MQTT","SQLite","Docker","PlatformIO","ESP32"],
    demo:{type:"compose", label:"Real dashboard demo", command:"docker compose up -d mosquitto gateway", url:"http://127.0.0.1:5000", note:"Uses synthetic/seeded data only. Advisory monitoring; not a certified safety function."},
    contribute:{goodFirst:"https://github.com/Gladson-K/vibrasense/issues", guide:"https://github.com/Gladson-K/vibrasense#contributing"},
    safetyTier:"safety-advisory",
    featured:true
  },
  {
    slug:"vibeguard",
    repo:"Gladson-K/vibeguard",
    title:"VibeGuard",
    tagline:"Edge vibration anomaly monitor for workshops using ESP32-S3 firmware, FastAPI gateway, and TinyML.",
    domain:"Embedded & Edge",
    scope:[
      "Runs a FastAPI gateway with MQTT ingestion for edge vibration nodes and a live dashboard.",
      "Includes TinyML autoencoder artifacts and end-to-end V1/V2 test suites via Docker/Make targets.",
      "Supports hardware and simulation paths for workshop pump/motor monitoring."
    ],
    useCases:["Detect abnormal vibration patterns in small workshop machines.", "Evaluate TinyML anomaly models on edge telemetry.", "Demonstrate an end-to-end sensor-to-dashboard monitoring stack."],
    stack:["Python","FastAPI","MQTT","TinyML","ESP32-S3","Docker"],
    demo:{type:"compose", label:"Gateway dashboard demo", command:"make up", url:"http://localhost:18000", note:"Use synthetic/simulated node data. Advisory only; no certified safety claim."},
    contribute:{goodFirst:"https://github.com/Gladson-K/vibeguard/issues", guide:"https://github.com/Gladson-K/vibeguard/blob/main/README.md"},
    safetyTier:"safety-advisory",
    featured:true
  },
  {
    slug:"stratum",
    repo:"Gladson-K/Stratum",
    title:"Stratum",
    tagline:"AI-assisted system design workspace with diagram-as-code, critique agents, and queueing simulation.",
    domain:"Engineering Systems",
    scope:[
      "Provides a shared canvas where architecture diagrams sync two-way with Mermaid/DSL representations.",
      "Runs specialist critique agents and queueing-based latency/throughput/cost simulations for designs.",
      "Supports real-time collaboration via Yjs and optional LLM-assisted generation/review in offline-safe modes."
    ],
    useCases:["Draft and critique system architecture before implementation.", "Estimate saturation, SLO risk, and cost for a proposed design.", "Collaborate on architecture diagrams with live multi-user editing."],
    stack:["TypeScript","React","Node.js","Yjs","Vite","Docker"],
    demo:{type:"compose", label:"Real web app demo", command:"cd stratum-v1 && docker compose up --build", url:"http://localhost:8787", note:"Runs locally. LLM reviewer is optional; do not provide API keys in public demos."},
    contribute:{goodFirst:"https://github.com/Gladson-K/Stratum/issues", guide:"https://github.com/Gladson-K/Stratum/blob/main/stratum-v1/README.md"},
    safetyTier:"standard",
    featured:true
  },
  {
    slug:"quantsentinel",
    repo:"Gladson-K/QuantSentinel",
    title:"QuantSentinel",
    tagline:"Decision-graph workspace that detects conflicts, supersession, dependencies, and staleness across decisions.",
    domain:"Engineering Systems",
    scope:[
      "Models organizational decisions as a graph with rationale, assumptions, and dependency links.",
      "Detects conflicting, repeated, stale, or superseded decisions through versioned V1-V5 implementations.",
      "Includes CLI and web surfaces with Dockerized tests and example fixtures."
    ],
    useCases:["Track engineering/product decisions and their downstream impact.", "Prevent decision amnesia in fast-moving teams.", "Audit decision quality and staleness before major releases."],
    stack:["Python","Docker","Graph modeling","CLI/Web"],
    demo:{type:"compose", label:"Web + test demo", command:"docker compose run --rm test && docker compose run --rm web", url:"http://localhost:8080", note:"Use bundled fixtures only. No confidential decision data."},
    contribute:{goodFirst:"https://github.com/Gladson-K/QuantSentinel/issues", guide:"https://github.com/Gladson-K/QuantSentinel/blob/main/README.md"},
    safetyTier:"standard",
    featured:true
  },
  {
    slug:"productmesh",
    repo:"Gladson-K/productmesh",
    title:"ProductMesh",
    tagline:"Local-first product lifecycle integrity workspace linking requirements, interfaces, SBOMs, evidence, and policy.",
    domain:"Engineering Systems",
    scope:[
      "Connects requirements, software, firmware, hardware interfaces, SBOMs, verification evidence, and release policy.",
      "Audits product workspaces/manifests for mismatches and missing evidence through CLI and local web UI.",
      "Supports SBOM ingestion, OpenAPI contract comparison, ONNX inspection, and local workspace history."
    ],
    useCases:["Run release-readiness integrity checks for connected products.", "Trace requirement-to-evidence coverage across hardware/software boundaries.", "Compare contracts and SBOMs before shipping."],
    stack:["Python","Local web UI","SBOM","OpenAPI","ONNX","CLI"],
    demo:{type:"local", label:"Local web demo", command:"python -m productmesh.cli serve", url:"http://127.0.0.1:8080", note:"Run locally with example workspaces. Treat untrusted manifests as hostile input."},
    contribute:{goodFirst:"https://github.com/Gladson-K/productmesh/issues", guide:"https://github.com/Gladson-K/productmesh/blob/main/CONTRIBUTING.md"},
    safetyTier:"standard",
    featured:true
  },
  {
    slug:"rantchit",
    repo:"Gladson-K/Rantchit",
    title:"Rantchit",
    tagline:"Ephemeral, zero-knowledge, end-to-end encrypted chat with one-time rooms and local AI URL-risk scoring.",
    domain:"Products & Interaction",
    scope:[
      "Creates short-lived encrypted chat rooms where the server relays ciphertext and never sees plaintext.",
      "Includes FastAPI backend, React frontend, Redis/Postgres services, and Caddy deployment profiles.",
      "Adds local URL-risk scoring and safety controls without server-side plaintext inspection."
    ],
    useCases:["Spin up a disposable private chat room.", "Demonstrate zero-knowledge real-time messaging architecture.", "Evaluate local-only safety signals for shared links."],
    stack:["Python","FastAPI","React","PostgreSQL","Redis","Caddy","Docker"],
    demo:{type:"compose", label:"Real web demo", command:"docker compose up -d --build", url:"http://localhost:8080", note:"Use dummy messages only. Do not share secrets or personal data in demo rooms."},
    contribute:{goodFirst:"https://github.com/Gladson-K/Rantchit/issues", guide:"https://github.com/Gladson-K/Rantchit/blob/main/README.md"},
    safetyTier:"privacy-sensitive",
    featured:true
  },
  {
    slug:"spechemobot",
    repo:"Gladson-K/Spechemobot",
    title:"Spechemobot",
    tagline:"ROS 2 and simulation workspace for chemical-process robotics with reproducible Docker deployment artifacts.",
    domain:"Embedded & Edge",
    scope:[
      "Packages ROS 2 robotics components and simulation assets for a chemistry-oriented robot workflow.",
      "Provides Docker deployment artifacts and third-party component structure for reproducible bring-up.",
      "Targets simulation-first validation before any physical actuation."
    ],
    useCases:["Reproduce a ROS 2 robot simulation environment.", "Experiment with robot behaviors in a controlled sim.", "Package robotics dependencies for consistent deployment."],
    stack:["ROS 2","Docker","Python/C++ ecosystem","Simulation"],
    demo:{type:"docs", label:"Sim/bring-up preview", command:"docker compose -f deployment/docker-v3/docker-compose.prod.yml config", url:"https://github.com/Gladson-K/Spechemobot", note:"Simulation-first. Do not run on physical hardware without safety interlocks and review."},
    contribute:{goodFirst:"https://github.com/Gladson-K/Spechemobot/issues", guide:"https://github.com/Gladson-K/Spechemobot/blob/main/README.md"},
    safetyTier:"safety-advisory",
    featured:false
  },
  {
    slug:"battery-assessment-analysis",
    repo:"Gladson-K/Battery_Assessment_Analysis",
    title:"Battery Safety Platform",
    tagline:"STM32F4 battery/thermal safety reference design with deterministic fault handling and advisory ML paths.",
    domain:"Embedded & Edge",
    scope:[
      "Implements deterministic battery/thermal safety control profiles for STM32F4 targets.",
      "Includes host tests, firmware builds, NAS demo stack, telemetry ingestion, and dashboard/API components.",
      "Keeps ML advisory-only while rule-based protection remains authoritative."
    ],
    useCases:["Prototype battery-pack protection logic and telemetry.", "Run host-side safety tests and firmware profile builds.", "Evaluate advisory ML against deterministic safety rules."],
    stack:["C","STM32","Python","Docker","InfluxDB/Grafana"],
    demo:{type:"compose", label:"NAS demo (synthetic)", command:"./deploy.sh --profile demo", url:"http://localhost:3000", note:"Use only synthetic/demo data. Not a certified BMS or safety product."},
    contribute:{goodFirst:"https://github.com/Gladson-K/Battery_Assessment_Analysis/issues", guide:"https://github.com/Gladson-K/Battery_Assessment_Analysis/blob/main/README.md"},
    safetyTier:"safety-advisory",
    featured:true
  },
  {
    slug:"frontierforge",
    repo:"Gladson-K/frontierforge",
    title:"FrontierForge",
    tagline:"CPU-only workbench for quantum, neuromorphic, photonic, CA, reversible, and reservoir-computing experiments.",
    domain:"Research & Simulation",
    scope:[
      "Provides deterministic CLI demos for multiple frontier-computation models on CPU-only Python.",
      "Includes quantum, neuromorphic, photonic, cellular automata, reversible, and reservoir engines.",
      "Outputs reproducible JSON/console results for comparison and exploration."
    ],
    useCases:["Explore alternative computing paradigms without special hardware.", "Run quick algorithm demos for teaching or research notes.", "Compare model behavior on synthetic tasks."],
    stack:["Python","CLI","NumPy-light/Pure Python"],
    demo:{type:"local", label:"CLI demo", command:"python -m frontierforge.cli quantum-demo", url:"https://github.com/Gladson-K/frontierforge", note:"Local CLI demos; no external services required."},
    contribute:{goodFirst:"https://github.com/Gladson-K/frontierforge/issues", guide:"https://github.com/Gladson-K/frontierforge/blob/main/README.md"},
    safetyTier:"standard",
    featured:false
  },
  {
    slug:"rhs-dl-development",
    repo:"Gladson-K/RHS-DL-Development",
    title:"RHS-DL-Development",
    tagline:"Deep-learning framework for adaptive beamforming in Reconfigurable Holographic Surfaces with NAS research tracks.",
    domain:"Research & Simulation",
    scope:[
      "Explores RHS adaptive beamforming with deep learning and holographic/near-field channel models.",
      "Includes NAS recipes, baseline comparisons, plots, and reproducible simulation workflows.",
      "Targets research comparison of learned beamformers against classical baselines."
    ],
    useCases:["Run beamforming/NAS experiments on simulated wireless channels.", "Compare learned models against MMSE/classical baselines.", "Visualize beam patterns and training/search behavior."],
    stack:["Python","PyTorch","Simulation","Docker"],
    demo:{type:"local", label:"Plot/CLI preview", command:"make -f Makefile.halobeamgnnNet", url:"https://github.com/Gladson-K/RHS-DL-Development", note:"Research code; uses simulated data. Run heavy jobs only with resource awareness."},
    contribute:{goodFirst:"https://github.com/Gladson-K/RHS-DL-Development/issues", guide:"https://github.com/Gladson-K/RHS-DL-Development/blob/main/README.md"},
    safetyTier:"standard",
    featured:false
  },
  {
    slug:"hss-lss-separation",
    repo:"Gladson-K/HSS_LSS_SEPARATION",
    title:"Heart/Lung Sound Separation",
    tagline:"Experimental wavelet + deep-learning prototype for heart/lung sound separation; research-only and non-clinical.",
    domain:"Health & Bioscience",
    scope:[
      "Prototypes wavelet-transform and deep-learning approaches for separating heart and lung sounds.",
      "Contains experiment outputs and model exploration code for biomedical signal processing research.",
      "Documents incomplete/experimental status and should not be used for diagnosis."
    ],
    useCases:["Research audio source separation for auscultation signals.", "Inspect experiment plots and prototype model behavior.", "Serve as a baseline for safer future biomedical-audio experiments."],
    stack:["Python","Signal Processing","Deep Learning","Wavelets"],
    demo:{type:"none", label:"Generated research preview", command:"git clone https://github.com/Gladson-K/HSS_LSS_SEPARATION.git", url:"https://github.com/Gladson-K/HSS_LSS_SEPARATION", note:"No live demo. Research prototype only; not for medical diagnosis or clinical use. No health data included."},
    contribute:{goodFirst:"https://github.com/Gladson-K/HSS_LSS_SEPARATION/issues", guide:"https://github.com/Gladson-K/HSS_LSS_SEPARATION/blob/main/README.md"},
    safetyTier:"health-research",
    featured:false
  },
  {
    slug:"casmi26",
    repo:"Gladson-K/CASMI26",
    title:"CASMI26",
    tagline:"CPU-first metabolomics workspace for public assets, retrieval baselines, and resumable Optuna architecture search.",
    domain:"Health & Bioscience",
    scope:[
      "Bootstraps public CASMI/metabolomics assets and provides CPU-first retrieval and model-search workflows.",
      "Includes resumable Optuna architecture search and baseline submission generation scripts.",
      "Focuses on reproducible, inspectable pipelines for molecular identification experiments."
    ],
    useCases:["Run CPU-friendly metabolomics baselines.", "Search model/training configurations with Optuna.", "Prepare CASMI submission artifacts from public data."],
    stack:["Python","Optuna","Metabolomics","CLI"],
    demo:{type:"local", label:"CLI preview", command:"python -m src.cli bootstrap --help", url:"https://github.com/Gladson-K/CASMI26", note:"Uses public datasets/assets only. Large downloads are optional and user-approved."},
    contribute:{goodFirst:"https://github.com/Gladson-K/CASMI26/issues", guide:"https://github.com/Gladson-K/CASMI26/blob/main/README.md"},
    safetyTier:"standard",
    featured:false
  },
  {
    slug:"detectivegame",
    repo:"Gladson-K/DetectiveGame",
    title:"Detective Game (MARKED)",
    tagline:"Open-source hidden-object detective game where each player gets a randomized case set across storylines.",
    domain:"Products & Interaction",
    scope:[
      "Builds a Unity-based detective/hidden-object game with randomized case selection per playthrough.",
      "Includes editor tooling, storyline data structures, and build scripts for multiple platforms.",
      "Encourages community-created storylines and assets through branch-based contributions."
    ],
    useCases:["Play or extend a narrative detective game.", "Create new case storylines and hidden-object scenes.", "Learn Unity project structure for a content-driven game."],
    stack:["Unity","C#","GameDev","Docker (dev)"] ,
    demo:{type:"none", label:"Generated game preview", command:"docker build -t detective-game-dev .", url:"https://github.com/Gladson-K/DetectiveGame", note:"No headless runtime demo; Unity Editor required for interactive play. Asset provenance must be respected."},
    contribute:{goodFirst:"https://github.com/Gladson-K/DetectiveGame/issues", guide:"https://github.com/Gladson-K/DetectiveGame/blob/main/README.md"},
    safetyTier:"standard",
    featured:false
  },
  {
    slug:"luvex",
    repo:"Gladson-K/luvex",
    title:"Luvex",
    tagline:"Python package implementing classic ML algorithms from scratch for learning and experimentation.",
    domain:"Software & ML",
    scope:[
      "Implements core machine-learning algorithms from scratch, including regression and classification models.",
      "Provides a simple package structure for educational experimentation and understanding algorithm mechanics.",
      "Focuses on readable implementations over framework-heavy abstractions."
    ],
    useCases:["Learn how classic ML algorithms work internally.", "Prototype simple models without heavy ML frameworks.", "Use as a teaching/reference package for ML basics."],
    stack:["Python","NumPy","Machine Learning"],
    demo:{type:"local", label:"CLI/Notebook preview", command:"pip install luvex", url:"https://github.com/Gladson-K/luvex", note:"Educational library; validate before production use."},
    contribute:{goodFirst:"https://github.com/Gladson-K/luvex/issues", guide:"https://github.com/Gladson-K/luvex/blob/main/README.md"},
    safetyTier:"standard",
    featured:false
  },
  {
    slug:"neat-open-hardware-challenge",
    repo:"Gladson-K/neat-open-hardware-challenge",
    title:"NEAT Open Hardware Challenge",
    tagline:"Forked challenge workspace for building a real-time brain-signal decoder under a 10 µW power budget.",
    domain:"Embedded & Edge",
    scope:[
      "Tracks the NEAT open-hardware challenge focused on ultra-low-power neural decoding on constrained hardware.",
      "Provides challenge context, constraints, and a base for experiment submissions and hardware-oriented exploration.",
      "Forked upstream reference preserved for contribution and experimentation."
    ],
    useCases:["Explore low-power neural decoding constraints.", "Prototype algorithms for implant-class power budgets.", "Contribute improvements back through fork/upstream workflow."],
    stack:["Hardware/ML challenge","Documentation","Open hardware"],
    demo:{type:"none", label:"Generated challenge preview", command:"git clone https://github.com/Gladson-K/neat-open-hardware-challenge.git", url:"https://github.com/Gladson-K/neat-open-hardware-challenge", note:"Forked challenge repo. No local runnable demo configured in this portfolio; follow upstream instructions."},
    contribute:{goodFirst:"https://github.com/Gladson-K/neat-open-hardware-challenge/issues", guide:"https://github.com/Gladson-K/neat-open-hardware-challenge/blob/main/README.md"},
    safetyTier:"standard",
    featured:false
  }
];
await fs.mkdir(dir,{recursive:true});
for (const item of items) {
  await fs.writeFile(path.join(dir, `${item.slug}.json`), JSON.stringify(item,null,2)+"\n");
}
console.log('seeded', items.length);
