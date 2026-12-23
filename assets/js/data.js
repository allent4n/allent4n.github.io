/* =====================================================================
   SITE CONTENT — edit this file to update the website.
   Everything rendered from data (menus, publications, news, journey,
   co-author graph, class videos) lives here. Static prose (About, Research,
   Awards & service, Experience) lives in index.html.

   Author markers:  † = equal contribution (co-first)   * = corresponding
   Publications show the abstract (or overview); tldr/summary feed search only.
   ===================================================================== */
window.SITE = {
  profile: {
    name: "Zusheng (Allen) Tan",
    me: "Zusheng Tan",
    email: "allentan@ln.hk",
    location: "Hong Kong",
    timezone: "Asia/Hong_Kong",
    links: {
      scholar: "https://scholar.google.com/citations?user=stTO7pwAAAAJ&hl=en",
      orcid: "https://orcid.org/0009-0003-0720-8576",
      github: "https://github.com/allent4n",
      school: "https://www.ln.edu.hk/sds",
      advisor: "https://billy322.github.io/",
      cv: "assets/cv/Zusheng-Tan-CV.pdf"
    },
    updated: "December 2026"
  },

  /* Menus. The sidebar (pages + "On this page") and the phone menu are built
     from this list.
       href:  the page's folder, relative to the site root ("" = main page)
       id:    must match id="…" on that page's section
       sub:   true = part of the section above it (shown indented)
     Keep sections in the order they appear on the page.
     The Travels page (travel/) is hidden for now: it isn't in this list, so no
     menu links to it. To show it again, add back:
       { page: "travel", label: "Travels", href: "travel/", icon: "travel", sections: [
         { id: "map", label: "Map" }, { id: "albums", label: "Albums" } ] } */
  nav: [
    { page: "home", label: "About me", href: "", icon: "home", sections: [
      { id: "about", label: "About" },
      { id: "news", label: "News" },
      { id: "research", label: "Research" },
      { id: "journey", label: "Summarization journey" },
      { id: "awards", label: "Awards & service" },
      { id: "experience", label: "Experience" }
    ] },
    { page: "projects", label: "Projects", href: "projects/", icon: "projects", sections: [
      { id: "smart-toilet", label: "Smart Toilet" },
      { id: "wcSim", label: "Simulator", sub: true },
      { id: "ai-for-kids", label: "AI for Kids" },
      { id: "arcade", label: "AI arcade", sub: true },
      { id: "cohorts", label: "Cohorts", sub: true },
      { id: "lessons", label: "Class videos", sub: true }
    ] },
    { page: "publications", label: "Publications & Lab", href: "publications/", icon: "publications", sections: [
      { id: "lab", label: "Lab" },
      { id: "fusion", label: "BridgeNet", sub: true },
      { id: "evolab", label: "Evolution Lab", sub: true },
      { id: "fedsim", label: "Federated round", sub: true },
      { id: "publications", label: "Publications" }
    ] }
  ],

  /* Research themes — colors are validated for color-vision deficiency
     (adjacent ΔE ≥ 8 in light & dark). Order is fixed; do not re-order. */
  themes: [
    { id: "mms", label: "Multimodal summarization & LLMs", short: "Multimodal & LLMs" },
    { id: "ec",  label: "Evolutionary computation",          short: "Evolutionary" },
    { id: "fl",  label: "Federated learning & IoT",          short: "Federated & IoT" },
    { id: "ds",  label: "Graphs & applied data science",     short: "Graphs & data" }
  ],

  publications: [
    {
      id: "lens",
      alias: "LENS",
      title: "Localize-then-summarize: Enhancing scientific multimodal summarization with facet-aware cross-modal memory",
      authors: ["Zusheng Tan", "Jing-Yu Ji", "Wenhui Yu", "Ngai Fung Ng", "Fan Yang", "Jeff Tang", "Ken Fong", "Jing Li", "Sam Kwong", "Billy Chiu"],
      venue: "Information Processing & Management", venueShort: "IP&M",
      details: "vol. 64, no. 1, 104987", year: 2027, date: "2026-06-25", type: "journal",
      themes: ["mms"], selected: true,
      url: "https://www.sciencedirect.com/science/article/pii/S030645732600378X",
      doi: "10.1016/j.ipm.2026.104987", code: "https://github.com/allent4n/LENS",
      figure: { src: "assets/img/fig-lens.webp", w: 696, h: 518, caption: "LENS: a cross-modal facet localizer (top) finds the talk segment for each paper section; a memory-enhanced faceted summarizer (bottom) writes the section-aware abstract." },
      cites: 0,
      tldr: "First find the talk-video segment for each section of a paper, then summarize with cross-modal memory. Beats strong baselines while using 71% less GPU.",
      summary: "Papers have facets (Introduction, Methods, …) and increasingly come with recorded talks. LENS is a two-stage summarizer: a cross-modal facet localizer aligns presentation segments with paper sections, then a memory-enhanced summarizer reasons across modalities and facets. On the new MFS-SciSum dataset (2.7k paper–talk pairs) it beats CLIP- and Transformer-based baselines by 10–15 points in Recall and 1–5 points in ROUGE.",
      abstract: "Scientific papers follow structured facets (e.g., Introduction, Methods), and modern research dissemination increasingly incorporates multimodal formats like presentation videos and audio. This shift necessitates summarization systems that can process both structured and multimodal information. This work proposes Localize-then-Summarize (LENS), a two-stage scientific summarizer that first localizes relevant presentation segments that align with paper facets; followed by summarizing them via memory-augmented reasoning that models dependencies across modalities and facets. On a new MFS-SciSum dataset with 2.7k aligned paper–presentation pairs, the LENS localizer and summarizer achieve Recall@0.5/0.7 scores of 40.83/23.06, and ROUGE-1/2/L scores of 44.71/15.26/21.64, outperforming strong baselines like CLIP and Transformer by 10–15 points in Recall and 1–5 points in ROUGE (resp.). Additionally, the LENS summarizer reduces GPU usage by 71%, notably improving generation efficiency.",
      bibtex: String.raw`@article{tan2027localize,
  title   = {Localize-then-summarize: Enhancing scientific multimodal summarization with facet-aware cross-modal memory},
  author  = {Tan, Zusheng and Ji, Jing-Yu and Yu, Wenhui and Ng, Ngai Fung and Yang, Fan and Tang, Jeff and Fong, Ken and Li, Jing and Kwong, Sam and Chiu, Billy},
  journal = {Information Processing \& Management},
  volume  = {64},
  number  = {1},
  pages   = {104987},
  year    = {2027},
  doi     = {10.1016/j.ipm.2026.104987}
}`
    },
    {
      id: "cec26fuzzy",
      title: "A Surrogate-Assisted Differential Evolution Using Fuzzy Logic for Expensive Constrained Optimization",
      authors: ["Shengqi Gui", "Zusheng Tan", "Jing-Yu Ji", "Sanyou Zeng"],
      venue: "IEEE Congress on Evolutionary Computation (CEC 2026)", venueShort: "CEC",
      details: "pp. 1–6", year: 2026, date: "2026-06-01", type: "conference",
      themes: ["ec"],
      url: "https://doi.org/10.1109/cec69861.2026.11727100", doi: "10.1109/cec69861.2026.11727100",
      cites: 0,
      tldr: "An MLP surrogate plus a fuzzy-logic penalty steer differential evolution toward feasibility on expensive, equality-constrained problems.",
      summary: "Equality constraints are common in constrained optimization but under-explored when every evaluation is expensive. This work couples a multilayer-perceptron surrogate with a type-1 Mamdani fuzzy inference system that sets penalties adaptively (no hand-designed penalty function) inside differential evolution, focusing a limited budget on promising feasible regions.",
      abstract: "In recent years, surrogate-assisted evolutionary algorithms have demonstrated strong capability for solving expensive constrained optimization problems. Although much of the existing literature concentrates on cases dominated by inequality constraints, expensive optimization with equality constraints remains comparatively underexplored, despite equality constraints being common in classical constrained formulations. To address this issue, this paper develops a new framework that couples a multilayer perceptron regression surrogate with a rule-based fuzzy inference mechanism and differential evolution (DE) for efficient equality-constrained search under limited evaluation budgets. Specifically, we design a type-1 Mamdani fuzzy inference system to realize a self-adaptive penalty strategy without prescribing an explicit functional form for the penalty mapping. The MLP surrogate and the fuzzy rule-based penalty function are embedded into the DE process to jointly steer the population toward feasibility. With surrogate guidance, the algorithm can allocate more search effort to exploring and refining promising feasible regions. Experimental studies further verify the effectiveness and practical potential of the proposed surrogate-assisted evolutionary approach for challenging expensive equality-constrained optimization tasks.",
      bibtex: String.raw`@inproceedings{gui2026surrogate,
  title     = {A Surrogate-Assisted Differential Evolution Using Fuzzy Logic for Expensive Constrained Optimization},
  author    = {Gui, Shengqi and Tan, Zusheng and Ji, Jing-Yu and Zeng, Sanyou},
  booktitle = {2026 IEEE Congress on Evolutionary Computation (CEC)},
  pages     = {1--6},
  year      = {2026},
  doi       = {10.1109/CEC69861.2026.11727100}
}`
    },
    {
      id: "cec26pwm",
      title: "Constrained Optimal Pulse-Width Modulation Using Dual-Population Differential Evolution",
      authors: ["Shengqi Gui", "Zusheng Tan", "Jing-Yu Ji", "Billy Chiu"],
      venue: "IEEE Congress on Evolutionary Computation (CEC 2026)", venueShort: "CEC",
      details: "pp. 1–6", year: 2026, date: "2026-06-01", type: "conference",
      themes: ["ec"],
      url: "https://doi.org/10.1109/cec69861.2026.11727247", doi: "10.1109/cec69861.2026.11727247",
      cites: 0,
      tldr: "Two cooperating populations, one racing to feasibility and one keeping diversity, find better PWM controls for multilevel inverters.",
      summary: "Optimal pulse-width modulation for multilevel inverters comes with coupled nonlinear equality and inequality constraints. In this dual-population evolutionary algorithm, one population races to feasibility while the other keeps exploring, and elite-offspring selection links the two. It outperforms state-of-the-art methods on 18 benchmarks and on practical PWM designs.",
      abstract: "Synchronous optimal pulse-width modulation (PWM) is an effective means of improving multilevel inverter operation, thereby supporting steady and uninterrupted power delivery in consumer-electronics applications. The associated design task is inherently difficult because PWM optimization is commonly formulated with coupled nonlinear equality and inequality constraints, under which many classical optimizers become unreliable. In this paper, we develop a cooperative constrained evolutionary algorithm with two interacting populations. The first population is primarily guided by a constraint-handling technique to rapidly approach feasibility, while the second population coevolves to preserve search diversity and assist exploration. After the feasible region is sufficiently identified, the first population shifts its emphasis toward objective minimization and adopts an alternative constraint-handling strategy. The two populations are linked through an elite-offspring selection mechanism so that information exchange promotes coordinated progress. The proposed method is assessed in two stages. We first validate both overall performance and the benefit of the cooperative mechanism on 18 standard constrained benchmarks. We then apply the algorithm to practical synchronous optimal PWM design for multilevel inverters with different numbers of voltage levels. Statistical comparisons show that the proposed approach consistently outperforms several state-of-the-art algorithms in producing high-quality PWM control solutions.",
      bibtex: String.raw`@inproceedings{gui2026constrained,
  title     = {Constrained Optimal Pulse-Width Modulation Using Dual-Population Differential Evolution},
  author    = {Gui, Shengqi and Tan, Zusheng and Ji, Jing-Yu and Chiu, Billy},
  booktitle = {2026 IEEE Congress on Evolutionary Computation (CEC)},
  pages     = {1--6},
  year      = {2026},
  doi       = {10.1109/CEC69861.2026.11727247}
}`
    },
    {
      id: "mfg",
      alias: "MFG-SciSum",
      title: "MFG-SciSum: A multimodal faceted graph framework for scientific summarization",
      authors: ["Wenhui Yu†", "Zusheng Tan†", "Fan Yang", "Jing Li", "Shen Gao", "Wai Lam", "Sam Kwong", "Billy Chiu"],
      venue: "Information Sciences", venueShort: "INS",
      details: "vol. 729, 122851", year: 2026, date: "2025-11-01", type: "journal",
      themes: ["mms"], selected: true,
      url: "https://www.sciencedirect.com/science/article/abs/pii/S0020025525009879",
      doi: "10.1016/j.ins.2025.122851", code: "https://github.com/Kwanheiyu2001/MFG-SciSum",
      cites: 1,
      tldr: "Text spans, video segments and audio snippets from papers and their talks become typed nodes in one graph, which is then condensed into a faceted summary.",
      summary: "MFG-SciSum represents fine-grained elements of papers and their presentations (text spans, visual segments, audio snippets) as distinct node types in a multimodal faceted graph. A Heterogeneous Graph Refiner and a Heterogeneous Graph Condenser distil the salient content into summary-focused representations, beating uni- and multimodal baselines in both automatic and human evaluations.",
      overview: "Scientific papers are organized into structured facets (e.g., Introduction, Methods), and research dissemination increasingly includes presentation videos and audio, so summarizers need to integrate both structure and modalities. MFG-SciSum builds a Multimodal Faceted Graph whose nodes are text spans, visual segments and audio snippets drawn from both papers and presentations. A Heterogeneous Graph Refiner and a Heterogeneous Graph Condenser refine and distil the salient information into summary-focused representations. The model outperforms uni- and multimodal baselines across automatic and human evaluations, demonstrating the value of graph-based cross-modal modeling for scientific summarization.",
      bibtex: String.raw`@article{yu2026mfg,
  title   = {{MFG-SciSum}: A multimodal faceted graph framework for scientific summarization},
  author  = {Yu, Wenhui and Tan, Zusheng and Yang, Fan and Li, Jing and Gao, Shen and Lam, Wai and Kwong, Sam and Chiu, Billy},
  journal = {Information Sciences},
  volume  = {729},
  pages   = {122851},
  year    = {2026},
  doi     = {10.1016/j.ins.2025.122851},
  note    = {Equal contribution: W. Yu and Z. Tan}
}`
    },
    {
      id: "greenbonds",
      title: "Green Bonds and Energy Markets Under Climate Risk Shock: A Spillover Perspective",
      authors: ["Yun Xu", "Xiaoliang Guo", "Wei Jiang", "Zusheng Tan", "Billy Chiu"],
      venue: "Sustainability", venueShort: "Sustainability",
      details: "vol. 18, no. 7, 3522", year: 2026, date: "2026-04-03", type: "journal",
      themes: ["ds"],
      url: "https://www.mdpi.com/2071-1050/18/7/3522", doi: "10.3390/su18073522",
      pdf: "https://www.mdpi.com/2071-1050/18/7/3522/pdf",
      cites: 1,
      tldr: "Climate-risk shocks amplify spillovers between energy markets and green bonds, especially at the extremes.",
      summary: "Using quantile VAR, time- and frequency-domain analyses and quantile-on-quantile regression, the study shows spillovers peak under extreme shocks and intensify when climate risk is high. Coal markets and green bonds act as net receivers of spillovers, which makes them candidate hedging instruments.",
      abstract: "In the context of escalating climate change, it is imperative to understand its multifaceted impacts on financial markets, as climate risks not only affect the low-order moments (mean and variance) but also the high-order moments (skew and kurtosis) of the energy market and the bond market. This study employs a quantile vector autoregressive framework, a combination of time-domain and frequency-domain analyses, and quantile-to-quantile regression to assess the dynamic spillover effects under varying market conditions. The results reveal that spillover effects are particularly pronounced during extreme events, both high positive shocks (above the 80th percentile) or high negative changes (below the 20th percentile). Furthermore, during periods of high climate risks, the dynamic interaction between the energy market and green bonds intensifies, strengthening their roles in the context of spillover effects and altering their respective positions. Our findings also exhibit that the coal markets and green bonds act as net recipients of spillovers, highlighting their potential as effective hedging instruments. Finally, climate risks contribute to an increasing spillover of risk in the new energy sector, with the long-term trend showing the most significant growth in spillover intensity.",
      bibtex: String.raw`@article{xu2026green,
  title   = {Green Bonds and Energy Markets Under Climate Risk Shock: A Spillover Perspective},
  author  = {Xu, Yun and Guo, Xiaoliang and Jiang, Wei and Tan, Zusheng and Chiu, Billy},
  journal = {Sustainability},
  volume  = {18},
  number  = {7},
  pages   = {3522},
  year    = {2026},
  doi     = {10.3390/su18073522}
}`
    },
    {
      id: "litefl",
      alias: "LiteFL",
      title: "LiteFL: A Lightweight Privacy-Preserving Federated Learning Framework for Non-IID Distributed Wearable IoT Devices",
      authors: ["Fan Yang", "Billy Chiu", "Jing-Yu Ji", "Wenhui Yu", "Jeff Tang", "Zusheng Tan*"],
      venue: "International Conference on Engineering and Emerging Technologies (ICEET 2025)", venueShort: "ICEET",
      details: "pp. 1–6", year: 2025, date: "2025-10-22", type: "conference",
      themes: ["fl"],
      url: "https://ieeexplore.ieee.org/abstract/document/11424106", doi: "10.1109/iceet67911.2025.11424106",
      cites: 0,
      tldr: "Wearables keep only the light parts of the model, the server runs the heavy middle, and differential privacy plus homomorphic encryption guard the updates.",
      summary: "LiteFL splits a model into extractor, processor and classifier, offloading the compute-heavy processor to the server while clients keep lightweight modules. Differential privacy perturbs the data and fully homomorphic encryption secures aggregation. On a real wearable-IoT dataset it reaches AUC 0.939 and F1 0.845, over 5% above baselines, and eases cold-start.",
      abstract: "The rapid adoption of Wearable Internet of Things (WIoT) devices in smart cities has enabled a wide spectrum of applications. Although Federated Learning (FL) was once considered the silver bullet for privacy-preserving systems, it falls short in WIoT settings. This is primarily because deep learning (DL) models typically require extensive computation, which exceeds the limited processing capabilities of resource-constrained WIoT devices. Additionally, the non-independent and identically distributed (non-IID) nature of WIoT data hinders model convergence and generalization. To this end, we propose LiteFL, a lightweight privacy-preserving FL framework tailored for non-IID WIoT environments. LiteFL partitions the model into extractor, processor, and classifier modules, offloading the computation-intensive processor to the server while retaining lightweight components on clients. It integrates differential privacy (DP) for data perturbation and fully homomorphic encryption (FHE) for the proposed secure aggregation mechanism. Experiments on a real-world WIoT dataset demonstrate LiteFL achieves an AUC of 0.939 and F1-score of 0.845, outperforming baselines by over 5%. It also mitigates the cold-start problem in real-world applications by enabling knowledge transfer across heterogeneous distributions, advancing scalable, secure FL for resource-constrained WIoT systems.",
      bibtex: String.raw`@inproceedings{yang2025litefl,
  title     = {{LiteFL}: A Lightweight Privacy-Preserving Federated Learning Framework for Non-{IID} Distributed Wearable {IoT} Devices},
  author    = {Yang, Fan and Chiu, Billy and Ji, Jing-Yu and Yu, Wenhui and Tang, Jeff and Tan, Zusheng},
  booktitle = {2025 International Conference on Engineering and Emerging Technologies (ICEET)},
  pages     = {1--6},
  year      = {2025},
  doi       = {10.1109/ICEET67911.2025.11424106}
}`
    },
    {
      id: "poster",
      alias: "Sci-PosterLayout",
      title: "Scientific poster generation: A new dataset and approach",
      authors: ["Xinyi Zhong†", "Zusheng Tan†", "Jing Li", "Shen Gao", "Jing Ma", "Shanshan Feng", "Billy Chiu"],
      venue: "Pattern Recognition", venueShort: "PR",
      details: "vol. 164, 111507", year: 2025, date: "2025-03-05", type: "journal",
      themes: ["mms"], selected: true,
      url: "https://www.sciencedirect.com/science/article/abs/pii/S0031320325001670",
      doi: "10.1016/j.patcog.2025.111507", data: "https://github.com/kitman0000/Sci-PosterLayout-Data",
      cites: 8,
      tldr: "Sci-PosterLayout, a dataset of 1,226 real scientific posters, plus a template-free model that learns how researchers lay them out.",
      summary: "Automating poster creation saves researchers time, but existing tools are rule- or template-based and training data is scarce. We introduce Sci-PosterLayout (1,226 posters with diverse content, layouts and domains) and a template-free approach that pairs a seq2seq model with a Design Pattern Schema to generate high-quality, diverse layouts.",
      overview: "Automating poster creation from research papers saves scientists time, but training models for the task is hard because datasets are limited, and existing methods are mostly rule- or template-based, lacking the flexibility to adapt to different content and design requirements. This paper introduces Sci-PosterLayout, a dataset of 1,226 scientific posters with greater variety in content, layout and domains. A template-free method combining a seq2seq model with a Design Pattern Schema (DPS) learns diverse content and design patterns for poster layout generation. Evaluations against existing methods and datasets show the approach produces high-quality posters with diverse layouts.",
      bibtex: String.raw`@article{zhong2025scientific,
  title   = {Scientific poster generation: A new dataset and approach},
  author  = {Zhong, Xinyi and Tan, Zusheng and Li, Jing and Gao, Shen and Ma, Jing and Feng, Shanshan and Chiu, Billy},
  journal = {Pattern Recognition},
  volume  = {164},
  pages   = {111507},
  year    = {2025},
  doi     = {10.1016/j.patcog.2025.111507},
  note    = {Equal contribution: X. Zhong and Z. Tan}
}`
    },
    {
      id: "tevc25",
      title: "Surrogate-Assisted Evolutionary Algorithm for Expensive Optimization with Equality and Inequality Constraints",
      authors: ["Jing-Yu Ji", "Billy Chiu", "Zusheng Tan*", "Ben Niu", "Liping Liang", "Sam Kwong"],
      venue: "IEEE Transactions on Evolutionary Computation", venueShort: "TEVC",
      details: "early access", year: 2025, date: "2025-10-01", type: "journal",
      themes: ["ec"], selected: true,
      url: "https://ieeexplore.ieee.org/document/11208642", doi: "10.1109/tevc.2025.3623958",
      cites: 9,
      tldr: "An RBF-surrogate evolutionary algorithm that handles inequality constraints, equality constraints, or both, within 1,000 expensive evaluations.",
      summary: "Radial-basis-function networks approximate the expensive objective and every constraint, and a consensus-based infill criterion picks promising candidates. A hybrid local search (surrogate-driven evolution plus model-free gradient mutation) repairs promising infeasible solutions, while a stagnation rule switches between exploration and exploitation. The method is competitive on 58 test instances.",
      abstract: "The presence of equality and inequality constraints is of significant importance in expensive constrained optimization. This study aims to develop a surrogate-assisted evolutionary algorithm capable of addressing three types of constraints commonly encountered in expensive optimization problems: 1) those with only inequality constraints, 2) those with only equality constraints, and 3) those with both equality and inequality constraints. To achieve this, a radial basis function neural network is employed as a surrogate model to approximate expensive objective functions and individual constraints. Leveraging a consensus measure among all individual constraints, an improved infill sampling criterion is proposed to identify the most promising candidates. In addition, a hybrid local search strategy refines infeasible yet promising solutions via both surrogate-driven evolution and a model-free gradient-based mutation. To balance these search modes cost-effectively, a stagnation strategy enables adaptive switching between exploration and exploitation. Experimental results on 58 test instances demonstrate the efficacy of the proposed approach across all three constraint types under a strict budget of 1000 expensive function evaluations. These findings validate the methodology and show competitive performance relative to state-of-the-art methods.",
      bibtex: String.raw`@article{ji2025surrogate,
  title   = {Surrogate-Assisted Evolutionary Algorithm for Expensive Optimization with Equality and Inequality Constraints},
  author  = {Ji, Jing-Yu and Chiu, Billy and Tan, Zusheng and Niu, Ben and Liang, Liping and Kwong, Sam},
  journal = {IEEE Transactions on Evolutionary Computation},
  year    = {2025},
  doi     = {10.1109/TEVC.2025.3623958}
}`
    },
    {
      id: "coling25",
      alias: "Uni-SciSum",
      title: "Enhancing Large Language Models for Scientific Multimodal Summarization with Multimodal Output",
      authors: ["Zusheng Tan", "Xinyi Zhong", "Jing-Yu Ji", "Wei Jiang", "Billy Chiu"],
      venue: "Proceedings of the 31st International Conference on Computational Linguistics: Industry Track (COLING 2025)", venueShort: "COLING",
      details: "pp. 263–275, Abu Dhabi, UAE", year: 2025, date: "2025-01-19", type: "conference",
      themes: ["mms"], selected: true,
      url: "https://aclanthology.org/2025.coling-industry.22/",
      pdf: "https://aclanthology.org/2025.coling-industry.22.pdf",
      code: "https://github.com/allent4n/Uni-SciSum",
      figure: { src: "assets/img/fig-uni-scisum.webp", w: 1600, h: 764, caption: "Uni-SciSum: frozen unimodal encoders feed BridgeNet, whose learnable queries produce a fixed-length embedding. A LoRA-tuned LLM then decodes a text summary and selects a graphical abstract." },
      cites: null,
      tldr: "Uni-SciSum gives LLMs eyes and ears: BridgeNet fuses text, images, video and audio into a fixed-length embedding, so the model can write a summary and pick a graphical abstract.",
      summary: "Uni-SciSum targets Scientific Multimodal Summarization with Multimodal Output (SMSMO). BridgeNet, a query-based transformer, maps heterogeneous inputs into a fixed-length embedding for an LLM. Training has two stages, modal-to-modal pre-training and cross-modal instruction tuning, and the model beats uni- and multimodal methods on two new SMSMO datasets.",
      abstract: "The increasing integration of multimedia such as videos and graphical abstracts in scientific publications necessitates advanced summarization techniques. This paper introduces Uni-SciSum, a framework for Scientific Multimodal Summarization with Multimodal Output (SMSMO), addressing the challenges of fusing heterogeneous data sources (e.g., text, images, video, audio) and outputting multimodal summary within a unified architecture. Uni-SciSum leverages the power of large language models (LLMs) and extends its capability to cross-modal understanding through BridgeNet, a query-based transformer that fuses diverse modalities into a fixed-length embedding. A two-stage training process, involving modal-to-modal pre-training and cross-modal instruction tuning, aligns different modalities with summaries and optimizes for multimodal summary generation. Experiments on two new SMSMO datasets show Uni-SciSum outperforms uni- and multi-modality methods, advancing LLM applications in the increasingly multimodal realm of scientific communication.",
      bibtex: String.raw`@inproceedings{tan-etal-2025-enhancing,
  title     = {Enhancing Large Language Models for Scientific Multimodal Summarization with Multimodal Output},
  author    = {Tan, Zusheng and Zhong, Xinyi and Ji, Jing-Yu and Jiang, Wei and Chiu, Billy},
  booktitle = {Proceedings of the 31st International Conference on Computational Linguistics: Industry Track},
  month     = jan,
  year      = {2025},
  address   = {Abu Dhabi, UAE},
  publisher = {Association for Computational Linguistics},
  url       = {https://aclanthology.org/2025.coling-industry.22/},
  pages     = {263--275}
}`
    },
    {
      id: "smsmo",
      alias: "SMSMO · CMT-Sum",
      title: "SMSMO: Learning to generate multimodal summary for scientific papers",
      authors: ["Xinyi Zhong†", "Zusheng Tan†", "Shen Gao", "Jing Li", "Jiaxing Shen", "Jing-Yu Ji", "Jeff Tang", "Billy Chiu"],
      venue: "Knowledge-Based Systems", venueShort: "KBS",
      details: "vol. 310, 112908", year: 2025, date: "2024-12-30", type: "journal",
      themes: ["mms"], selected: true,
      url: "https://www.sciencedirect.com/science/article/abs/pii/S0950705124015429",
      doi: "10.1016/j.knosys.2024.112908",
      cites: 15,
      tldr: "Defines scientific multimodal summarization with multimodal output (choose the representative figure and write the summary) and introduces CMT-Sum to solve it.",
      summary: "Picking a representative image and writing a textual summary helps editors and readers digest papers faster. We release datasets for Scientific Multimodal Summarization with Multimodal Output (SMSMO) and propose CMT-Sum, a cross-modality, multi-task summarizer built for long scientific documents with fine-grained image–text alignment.",
      overview: "Selecting a representative image and generating a suitable textual summary for individual papers helps editors and readers save time in reading and understanding papers. This work introduces datasets for Scientific Multimodal Summarization with Multimodal Output (SMSMO). Unlike multimodal tasks performed on generic, medium-length content such as news, SMSMO must handle longer multimodal content with finer-grained interactions and semantic alignments between images and text. To address this, the paper proposes CMT-Sum, a cross-modality, multi-task learning summarizer.",
      bibtex: String.raw`@article{zhong2025smsmo,
  title   = {{SMSMO}: Learning to generate multimodal summary for scientific papers},
  author  = {Zhong, Xinyi and Tan, Zusheng and Gao, Shen and Li, Jing and Shen, Jiaxing and Ji, Jing-Yu and Tang, Jeff and Chiu, Billy},
  journal = {Knowledge-Based Systems},
  volume  = {310},
  pages   = {112908},
  year    = {2025},
  doi     = {10.1016/j.knosys.2024.112908},
  note    = {Equal contribution: X. Zhong and Z. Tan}
}`
    },
    {
      id: "iot",
      alias: "AGM-DE",
      title: "Heat-Pipe-Constrained IoT Device Layout via Multiobjective Differential Evolution",
      authors: ["Jing-Yu Ji", "Zusheng Tan", "Man-Leung Wong", "Jun Zhang"],
      venue: "IEEE Internet of Things Journal", venueShort: "IoT-J",
      details: "vol. 12, no. 7, pp. 8261–8275", year: 2025, date: "2024-11-14", type: "journal",
      themes: ["ec", "fl"],
      url: "https://ieeexplore.ieee.org/document/10753349/", doi: "10.1109/jiot.2024.3498445",
      cites: 14,
      tldr: "AGM-DE, differential evolution with adaptive gradient-based mutation, sets new best-known layouts for satellite IoT devices under heat-pipe constraints.",
      summary: "A tri-objective framework (TriGF) treats the objective and the constraints together, and adaptive gradient-based mutation shrinks the search space without becoming greedy. AGM-DE handles the constraints in 56 of 57 benchmark problems and improves on the best-known layouts for 40–90-node IoT configurations (80–180 variables).",
      abstract: "Solving large-scale, constrained, and nonlinear optimization problems is crucial for the Internet of Things (IoT) due to its wide range of real-life applications. However, there is no unified approach for handling constraints and optimizing objective functions. This article proposes a tri-objective general framework (TriGF) and an efficient differential evolution (DE) method enhanced with adaptive gradient-based mutation (AGM), termed AGM-DE. Within the TriGF, AGM-DE explores the entire feasible region by considering both constraints and the objective function. The goal is to achieve global optimality and fast convergence for the self-assembly of satellite IoT devices under constraints. AGM is an adaptive refinement technique that uses gradient information to reduce the search space and speed up optimization. In our AGM approach, we incorporate gradient information from the objective function to mitigate the negative effects of classic constraint-based gradient descent and reduce its inherent greediness. To validate AGM-DE’s effectiveness, we conducted extensive simulations on 57 benchmark problems with diverse dimensions and constraints. The results demonstrate AGM-DE’s exceptional ability to manage constraints in 56 of these 57 test functions, outperforming five leading methods in optimization efficacy and consistency. We also assessed AGM-DE’s application in optimizing IoT device self-assembly within a satellite layout, subject to heat pipe constraints. Comparative analyses highlight AGM-DE’s robustness and superior search capabilities in deriving layout schemes. Remarkably, these schemes outperform existing best known solutions for IoT configurations involving 40 to 90 nodes with 80 to 180 variables, confirming AGM-DE’s suitability for a wide range of large-scale constrained IoT challenges.",
      bibtex: String.raw`@article{ji2025heat,
  title   = {Heat-Pipe-Constrained {IoT} Device Layout via Multiobjective Differential Evolution},
  author  = {Ji, Jing-Yu and Tan, Zusheng and Wong, Man-Leung and Zhang, Jun},
  journal = {IEEE Internet of Things Journal},
  volume  = {12},
  number  = {7},
  pages   = {8261--8275},
  year    = {2025},
  doi     = {10.1109/JIOT.2024.3498445}
}`
    },
    {
      id: "jnca24",
      alias: "FedLSTMA",
      title: "Privacy-preserving federated learning for proactive maintenance of IoT-empowered multi-location smart city facilities",
      authors: ["Zusheng Tan", "Eric See-To", "Kwan-Yeung Lee", "Hong-Ning Dai", "Man-Leung Wong"],
      venue: "Journal of Network and Computer Applications", venueShort: "JNCA",
      details: "vol. 231, 103996", year: 2024, date: "2024-08-06", type: "journal",
      themes: ["fl"], selected: true,
      url: "https://www.sciencedirect.com/science/article/abs/pii/S1084804524001735",
      doi: "10.1016/j.jnca.2024.103996", code: "https://github.com/allent4n/FedLSTMA",
      figure: { src: "assets/img/fig-fedlstma.webp", w: 1278, h: 646, caption: "FedLSTMA: facilities upload encrypted local updates, the server aggregates them under fully homomorphic encryption, and every site downloads the improved global model." },
      cites: 37,
      tldr: "FedLSTMA lets smart public toilets across a city learn maintenance schedules together, using federated LSTM autoencoders and fully homomorphic encryption, without sharing raw data.",
      summary: "New smart facilities have little data, and data from different organisations is heterogeneous and privacy-sensitive. The framework pairs an FHE-secured federated learning platform with FedLSTMA, a federated LSTM autoencoder for proactive maintenance. Simulations on real IoT data from public toilets show it outperforms traditional ML and transfers knowledge to newly built facilities.",
      abstract: "The widespread adoption of the Internet of Things (IoT) and deep learning (DL) have facilitated a social paradigm shift towards smart cities, accelerating the rapid construction of smart facilities. However, newly constructed facilities often lack the necessary data to learn any predictive models, preventing them from being truly smart. Additionally, data collected from different facilities is heterogeneous or may even be privacy-sensitive, making it harder to train proactive maintenance management (PMM) models that are robust to provide services across them. These properties impose challenges that have not been adequately addressed, especially at the city level. In this paper, we present a privacy-preserving, federated learning (FL) framework that can assist management personnel to proactively manage the maintenance schedule of IoT-empowered facilities in different organizations through analyzing heterogeneous IoT data. Our framework consists of (1) an FL platform implemented with fully homomorphic encryption (FHE) for training DL models with time-series heterogeneous IoT data and (2) an FL-based long short-term memory autoencoder model, namely FedLSTMA, for facility-level PMM. To evaluate our framework, we did extensive simulations with real-world data harvested from IoT-empowered public toilets, demonstrating that the DL-based FedLSTMA outperformed other traditional machine learning (ML) algorithms and had a high level of generalizability and capabilities of transferring knowledge from existing facilities to newly constructed facilities under the situation of huge data heterogeneity. We believe that our framework can be a potential solution for overcoming the challenges inherent in managing and maintaining other smart facilities, ultimately contributing to the effective realization of smart cities.",
      bibtex: String.raw`@article{tan2024privacy,
  title   = {Privacy-preserving federated learning for proactive maintenance of {IoT}-empowered multi-location smart city facilities},
  author  = {Tan, Zu-Sheng and See-To, Eric W. K. and Lee, Kwan-Yeung and Dai, Hong-Ning and Wong, Man-Leung},
  journal = {Journal of Network and Computer Applications},
  volume  = {231},
  pages   = {103996},
  year    = {2024},
  doi     = {10.1016/j.jnca.2024.103996}
}`
    },
    {
      id: "hfusion",
      alias: "Hier-SciSum",
      title: "Multimodal Paper Summarization with Hierarchical Fusion",
      authors: ["Zusheng Tan", "Xinyi Zhong", "Billy Chiu"],
      venue: "International Conference on Engineering and Emerging Technologies (ICEET 2024)", venueShort: "ICEET",
      details: "pp. 1–6", year: 2024, date: "2024-12-27", type: "conference",
      themes: ["mms"],
      url: "https://ieeexplore.ieee.org/abstract/document/10913899", doi: "10.1109/iceet65156.2024.10913899",
      cites: 3,
      tldr: "Hier-SciSum fuses text with figures, video and audio pair by pair first, then all together, a hierarchical route to better paper summaries.",
      summary: "Papers now ship with videos and graphical abstracts, yet few summarizers fuse more than two modalities, let alone with missing data. Hier-SciSum's Hierarchical Multimodal Fusion module first captures pairwise cross-modal correlations with attention, then refines them with cross-attention masking. It outperforms uni- and multimodal models on a new multimodal paper summarization dataset.",
      abstract: "Modern scientific articles extend beyond plain text, with publishers such as Elsevier frequently supplementing their papers with videos and graphical abstracts (infographic summaries) to enhance the reading experience. Currently, paper summarizers capable of effectively fusing two or more modalities are scarce, and the complexity of integrating these diverse modalities, often with missing or incomplete data, calls for advanced modelling technologies. This paper introduces Hier-SciSum, a new model for Multimodal Paper Summarization (MPS), Hier-SciSum incorporates a Hierarchical Multimodal Fusion (HMF) module, which effectively integrates diverse modalities by first capturing pairwise intrinsic cross-modality correlations through attention mechanisms and then refining these relationships with cross-attention masking. This hierarchical approach allows for a progressive understanding of both low-level pairwise relationships and higher-level integrated representations. Extensive experiments conducted on a newly introduced MPS dataset showcase our model's effectiveness. Impressively, Hier-SciSum generates high-quality summaries, outperforming both uni- and multi-modality models.",
      bibtex: String.raw`@inproceedings{tan2024multimodal,
  title     = {Multimodal Paper Summarization with Hierarchical Fusion},
  author    = {Tan, Zusheng and Zhong, Xinyi and Chiu, Billy},
  booktitle = {2024 International Conference on Engineering and Emerging Technologies (ICEET)},
  pages     = {1--6},
  year      = {2024},
  doi       = {10.1109/ICEET65156.2024.10913899}
}`
    },
    {
      id: "pacis24",
      alias: "HGAT",
      title: "Homophily Graph Networks for Trustworthiness Prediction on Airbnb",
      authors: ["Zusheng Tan", "Billy Chiu", "Eric See-To", "Chang Liu"],
      venue: "Pacific Asia Conference on Information Systems (PACIS 2024)", venueShort: "PACIS",
      details: "Track: Sharing economy", year: 2024, date: "2024-06-09", type: "conference",
      themes: ["ds"],
      url: "https://aisel.aisnet.org/pacis2024/track16_shareecon/track16_shareecon/4/",
      pdf: "https://aisel.aisnet.org/cgi/viewcontent.cgi?article=1041&context=pacis2024",
      cites: null,
      tldr: "A heterogeneous graph attention network that reads social cues such as host–guest homophily to predict who is trustworthy on Airbnb.",
      summary: "User data on home-sharing platforms is heterogeneous and full of social cues, yet trust prediction has mostly used personal features. We build a Heterogeneous Information Graph of users and their interconnections and a Heterogeneous Graph Attention network that aggregates it selectively. On real Airbnb data it beats strong existing methods.",
      abstract: "On home-sharing platforms like Airbnb, the user-generated data provided by hosts and guests are valuable for user trustworthiness prediction (UTP). They convey not only personal information associated with individual users (e.g., age and gender), but also other social cues (e.g., host-guest homophily). However, user data have an intrinsic property of heterogeneity, which contains various types of entities and connections. Additionally, previous research in UTP primarily focused on users’ personal features, leaving the social features largely unexploited. In this paper, we propose a novel heterogeneous graph framework for UTP. Particularly, we build a Heterogeneous Graph Attention network (HGAT) on a Heterogeneous Information Graph (HIG). The HIG can integrate heterogeneous information from users and capture their interconnections, whilst the HGAT selectively aggregates this information for UTP. Experiments with a real-world Airbnb dataset showed that our method performed better than other cutting-edge methods, demonstrating an effective usage of our framework for UTP.",
      bibtex: String.raw`@inproceedings{tan2024homophily,
  title     = {Homophily Graph Networks for Trustworthiness Prediction on {Airbnb}},
  author    = {Tan, Zusheng and Chiu, Billy and See-To, Eric and Liu, Chang},
  booktitle = {Proceedings of the Pacific Asia Conference on Information Systems (PACIS)},
  year      = {2024},
  url       = {https://aisel.aisnet.org/pacis2024/track16_shareecon/track16_shareecon/4/}
}`
    },
    {
      id: "cec24",
      title: "Tri-Objective Differential Evolution with Gradient Information Reused for Constrained Optimization",
      authors: ["Sen Yang", "Zusheng Tan", "Jing-Yu Ji", "Haoran Xie", "Man-Leung Wong", "Sam Kwong"],
      venue: "IEEE Congress on Evolutionary Computation (CEC 2024)", venueShort: "CEC",
      details: "pp. 1–8", year: 2024, date: "2024-06-30", type: "conference",
      themes: ["ec"],
      url: "https://ieeexplore.ieee.org/abstract/document/10611991", doi: "10.1109/cec60901.2024.10611991",
      cites: 2,
      tldr: "Recasts a constrained problem as three objectives, including a density objective that keeps promising infeasible solutions alive, and reuses gradients to repair them.",
      summary: "ε-constraint handling is combined with niching: the problem becomes a tri-objective one with a density objective and an overall-constraint objective, so promising infeasible solutions survive longer and approach the feasible region from many directions. A gradient-repair mutation that reuses successful information refines them. Results match or beat the state of the art on 30 CEC 2020 real-world problems.",
      abstract: "Many real-world optimization problems are inherently constrained, presenting significant challenges to the application of evolutionary algorithms. Successfully managing these constraints while simultaneously optimizing the objective function requires a considerable degree of population diversity. To address this, we have developed a methodology that effectively combines an ε-constraint-handling method with a niching technique. The ε-constraint-handling method is specifically designed to manage constraints, while the niching technique aims to preserve population diversity. In our approach, a constrained optimization problem is transformed into a tri-objective optimization challenge, introducing two additional objectives: the density objective and the overall constraint objective. The density objective is a particularly innovative aspect of our method, as it prolongs the survival of promising yet infeasible solutions. This prolongation aids the evolutionary search in converging towards the feasible region from various directions, thereby increasing the chances of identifying optimal solutions. Moreover, an improved gradient repair mutation strategy, based on a successful information reuse approach, is implemented to further refine promising solutions. To evaluate the effectiveness of our method, we tested it on 30 real-world constrained optimization problems from the CEC 2020 benchmark test suite. The results demonstrate that our approach either exceeds or is equivalent to the performance of current state-of-the-art constrained optimization algorithms.",
      bibtex: String.raw`@inproceedings{yang2024tri,
  title     = {Tri-Objective Differential Evolution with Gradient Information Reused for Constrained Optimization},
  author    = {Yang, Sen and Tan, Zusheng and Ji, Jing-Yu and Xie, Haoran and Wong, Man Leung and Kwong, Sam},
  booktitle = {2024 IEEE Congress on Evolutionary Computation (CEC)},
  pages     = {1--8},
  year      = {2024},
  doi       = {10.1109/CEC60901.2024.10611991}
}`
    },
    {
      id: "asoc",
      title: "An ɛ-constrained multiobjective differential evolution with adaptive gradient-based repair method for real-world constrained optimization problems",
      authors: ["Jing-Yu Ji", "Zusheng Tan", "Sanyou Zeng", "Man-Leung Wong"],
      venue: "Applied Soft Computing", venueShort: "ASOC",
      details: "vol. 152, 111202", year: 2024, date: "2024-01-04", type: "journal",
      themes: ["ec"],
      url: "https://www.sciencedirect.com/science/article/abs/pii/S1568494623012206",
      doi: "10.1016/j.asoc.2023.111202",
      cites: 42,
      tldr: "An adaptive gradient-descent repair that uses the objective as well as the constraints to fix infeasible solutions, inside an improved ε-constrained multiobjective DE.",
      summary: "Rather than repairing infeasible solutions with constraint information alone, an adaptive gradient-descent repair also exploits the objective function and automates when to apply the repair. Paired with an enhanced ε-constrained multiobjective differential evolution, it is evaluated on 57 benchmark problems derived from real-world applications.",
      overview: "Incorporating objective-function information into constraint handling has drawn growing attention in evolutionary computation, and multiobjective formulations that optimize the objective and constraints simultaneously have emerged as a promising approach. This study proposes an adaptive gradient-descent-based repair method that improves both objective optimization and constraint satisfaction: it uses objective-function information to rectify infeasible solutions, reducing the limitations of a purely constraint-based approach and automating the application of repair. An enhanced ε-constrained multiobjective differential evolution algorithm is also developed, and the approach is assessed on 57 benchmark functions derived from real-world applications.",
      bibtex: String.raw`@article{ji2024epsilon,
  title   = {An $\varepsilon$-constrained multiobjective differential evolution with adaptive gradient-based repair method for real-world constrained optimization problems},
  author  = {Ji, Jing-Yu and Tan, Zusheng and Zeng, Sanyou and Wong, Man-Leung},
  journal = {Applied Soft Computing},
  volume  = {152},
  pages   = {111202},
  year    = {2024},
  doi     = {10.1016/j.asoc.2023.111202}
}`
    },
    {
      id: "tetci",
      title: "A Surrogate-Assisted Evolutionary Algorithm for Seeking Multiple Solutions of Expensive Multimodal Optimization Problems",
      authors: ["Jing-Yu Ji", "Zusheng Tan", "Sanyou Zeng", "Eric See-To", "Man-Leung Wong"],
      venue: "IEEE Transactions on Emerging Topics in Computational Intelligence", venueShort: "TETCI",
      details: "vol. 8, no. 1, pp. 377–388", year: 2024, date: "2023-08-15", type: "journal",
      themes: ["ec"],
      url: "https://ieeexplore.ieee.org/abstract/document/10218982", doi: "10.1109/tetci.2023.3301794",
      cites: 50,
      tldr: "Finds many optima instead of one when every evaluation is expensive, using adaptive region decomposition, an MLP surrogate and gradient-based local search.",
      summary: "Some expensive problems have several equally good answers, and engineers want all of them. This surrogate-assisted differential evolution adaptively decomposes the search space into promising sub-regions, then lets an MLP global surrogate and self-adaptive gradient-based mutation work on different sub-populations to locate multiple optima. It performs well across 20 test functions.",
      abstract: "Surrogate-assisted evolutionary algorithms for expensive optimization problems have gained considerable attention in recent years. In many real-world optimization problems, we may face expensive optimization problems with multiple optimal solutions. Locating multiple optima for such expensive problems is qualitatively challenging. This study proposes a surrogate-assisted differential evolution based on region decomposition to seek multiple optima for expensive multimodal optimization problems. In this study, we have designed three major components: 1) the adaptive region decomposition, 2) the multilayer perceptron-based global surrogate, and 3) the self-adaptive gradient descent-based local search. First, the improved adaptive region decomposition detects promising subregions at the beginning phase, and continuously discards inferior subregions successively. Second, the multilayer perceptron-based surrogate and self-adaptive gradient-based mutation work in a collaborative manner on distinct sub-populations to seek multiple optimal solutions. Overall, an attempt has been made to solve expensive multimodal optimization problems. Systematic experiments on 20 test functions show the encouraging and promising performance of our proposed approach.",
      bibtex: String.raw`@article{ji2024surrogate,
  title   = {A Surrogate-Assisted Evolutionary Algorithm for Seeking Multiple Solutions of Expensive Multimodal Optimization Problems},
  author  = {Ji, Jing-Yu and Tan, Zusheng and Zeng, Sanyou and See-To, Eric W. K. and Wong, Man-Leung},
  journal = {IEEE Transactions on Emerging Topics in Computational Intelligence},
  volume  = {8},
  number  = {1},
  pages   = {377--388},
  year    = {2024},
  doi     = {10.1109/TETCI.2023.3301794}
}`
    },
    {
      id: "thesis",
      title: "Scientific multimodal summarization: Integrating knowledge across textual, visual and auditory content",
      authors: ["Zusheng Tan"],
      venue: "PhD thesis, School of Data Science, Lingnan University", venueShort: "PhD thesis",
      details: "Supervisors: Prof. Billy Chiu & Prof. Man-Leung Wong", year: 2025, date: "2025-12-22", type: "thesis",
      themes: ["mms"],
      url: "https://commons.ln.edu.hk/otd/262",
      pdf: "https://commons.ln.edu.hk/cgi/viewcontent.cgi?article=1268&context=otd",
      cites: null,
      tldr: "Four models in one arc: CMT-Sum, Hier-SciSum, Uni-SciSum and LENS, each moving summarizers closer to how scientists actually communicate.",
      summary: "The thesis develops scientific multimodal summarization step by step. CMT-Sum writes summaries and picks graphical abstracts. Hier-SciSum fuses text, figures, video and audio hierarchically. Uni-SciSum connects modality encoders to an LLM through BridgeNet. LENS localizes the talk segment for each paper section before summarizing. Benchmark datasets are released along the way.",
      abstract: "As scientific publications increasingly incorporate multimodal content, ranging from textual descriptions to figures, tables, presentation videos, and audio, there is a growing need for summarization systems that can effectively process and integrate information across these diverse modalities. This work presents a comprehensive exploration of Scientific Multimodal Summarization, introducing a series of novel architectures and datasets aimed at advancing this emerging field. (1) We begin by introducing CMT-Sum, which integrates multimodal scientific source content (i.e., primarily paper text and figures) to generate high-quality textual summaries and identify representative graphical abstracts. We refer to this task as Scientific Multimodal Summarization with Multimodal Output, SMSMO. To validate the proposed model, we construct two datasets and introduce a new benchmark that combines automated and human evaluations to assess SMSMO performance. (2) We then extend our approach to handle richer multimodal input (i.e., paper text, figures, video frames, and audio tracks) and propose Hier-SciSum, a hierarchical fusion architecture that fuses the multimedia sources with a two-layer strategy: the first layer performs pairwise fusion between text and each other modality (e.g., text-video, text-audio, text-figure), while the second layer integrates these enriched representations through cross-modal fusion. The hierarchical design enables a deeper and more nuanced understanding of multimodal relationships. (3) To address the high computational cost associated with modeling four scientific modalities (text, figures, videos, and audios), we introduce Uni-SciSum, a lightweight yet effective transformer-based framework. This model employs a Query-Transformer-based BridgeNet as a modality-aware intermediary between modality-specific encoders and a large language model (LLM) decoder. By using cross-modal summary contrastive learning during pretraining and prompt-based learning during fine-tuning, the model efficiently learns to align and summarize across modalities. We release two benchmark datasets that include textual, visual, and auditory features along with the corresponding summaries. (4) To better capture the structured nature of long-form scientific content, particularly in multimedia documents following the structure of IMRaD (i.e., Introduction, Methods, Results, and Discussion), we propose “localize-then-summarize” LENS, a structure-aware summarizer. This model includes a Video Facet Localizer (VFL) to identify presentation video segments corresponding to specific paper sections and a Memory-enhanced Multifacet Summarizer (MMS) to generate structured-aware summaries. By employing cross-modal memory, LENS effectively captures faceted information and retrieves salient details across sections, thereby generating a comprehensive summary that preserves fine-grained, section-aware details. Together, this work offers a robust foundation for the future exploration of scientific multimodal summarization systems that aim to produce comprehensive, visually enriched, and structured summaries to enhance the efficiency of scientific communication.",
      bibtex: String.raw`@phdthesis{tan2025scientific,
  title  = {Scientific multimodal summarization: Integrating knowledge across textual, visual and auditory content},
  author = {Tan, Zusheng},
  school = {Lingnan University},
  address = {Hong Kong},
  year   = {2025},
  url    = {https://commons.ln.edu.hk/otd/262}
}`
    }
  ],

  /* The research arc of the PhD thesis, shown as an interactive stepper. */
  journey: [
    {
      id: "cmt", name: "CMT-Sum", paper: "smsmo", venue: "KBS 2025",
      inputs: ["text", "image"], outputs: ["summary", "ga"], motif: "multitask",
      tagline: "Write the summary and pick the figure that says it best.",
      text: {
        1: "Defines the task: read a paper's text and figures, then output a summary plus a graphical abstract.",
        2: "CMT-Sum is a cross-modality, multi-task summarizer: one head writes the text summary and another selects the most representative figure. It comes with two new SMSMO datasets and a benchmark that combines automatic and human evaluation.",
        3: "Scientific papers are long and their figures are fine-grained, unlike the news articles most multimodal summarizers are built for. CMT-Sum aligns image regions with text at a fine level and trains summary generation and image selection jointly, so each task informs the other. This established the SMSMO task (Scientific Multimodal Summarization with Multimodal Output) that the rest of the thesis builds on."
      },
      metrics: [["Inputs", "text + figures"], ["Outputs", "summary + graphical abstract"]]
    },
    {
      id: "hier", name: "Hier-SciSum", paper: "hfusion", venue: "ICEET 2024",
      inputs: ["text", "image", "video", "audio"], outputs: ["summary"], motif: "hierarchical",
      tagline: "Fuse pairwise first, then all at once.",
      text: {
        1: "Adds talk videos and audio. Fusion is hierarchical: text is paired with each modality first, then everything is fused together.",
        2: "Layer one performs pairwise fusion (text–figure, text–video, text–audio) to capture low-level cross-modal correlations. Layer two integrates these enriched representations through cross-modal fusion with attention masking, which also copes with missing modalities.",
        3: "Publishers increasingly attach videos and graphical abstracts to papers, yet summarizers that fuse more than two modalities were scarce. The Hierarchical Multimodal Fusion module learns both pairwise relations and higher-level joint representations, and it beat uni- and multimodal baselines on a new multimodal paper summarization dataset."
      },
      metrics: [["Inputs", "text + figures + video + audio"], ["Fusion", "pairwise → cross-modal"]]
    },
    {
      id: "uni", name: "Uni-SciSum", paper: "coling25", venue: "COLING 2025",
      inputs: ["text", "image", "video", "audio"], outputs: ["summary", "ga"], motif: "bridgenet",
      tagline: "Give an LLM eyes and ears, cheaply.",
      text: {
        1: "BridgeNet's learnable queries compress any mix of modalities into a fixed-length embedding that an LLM can read.",
        2: "Frozen unimodal encoders feed BridgeNet, a query-based transformer. Its learnable queries extract modality-specific features into a fixed-length embedding, and a LoRA-tuned LLM then writes the summary and selects a graphical abstract. Training has two stages: modal-to-modal pre-training, then cross-modal instruction tuning.",
        3: "Modelling four scientific modalities with a full transformer stack is expensive. Uni-SciSum keeps the encoders frozen and learns only the bridge and a low-rank adapter, guided by prompts that name the input and output modalities. It outperformed uni- and multimodal methods on two new SMSMO benchmark datasets."
      },
      metrics: [["Bridge", "8 learnable queries"], ["Training", "pre-train → instruction-tune"]]
    },
    {
      id: "lens", name: "LENS", paper: "lens", venue: "IP&M 2027",
      inputs: ["text", "video", "audio"], outputs: ["faceted"], motif: "localize",
      tagline: "Find the right moment in the talk, then summarize section by section.",
      text: {
        1: "Localize-then-summarize: match each paper section to its moment in the talk, then write a section-aware abstract.",
        2: "A cross-modal facet localizer predicts the start and end of the talk segment for each paper facet (Introduction, Methods, …). A memory-enhanced faceted summarizer then reads the fused segments with attention and compression memories that model dependencies across facets.",
        3: "Long papers follow the IMRaD structure, and their talks follow it too. LENS exploits that alignment. On the new MFS-SciSum dataset (2.7k aligned paper–presentation pairs), the localizer reaches Recall@0.5/0.7 of 40.83/23.06 and the summarizer reaches ROUGE-1/2/L of 44.71/15.26/21.64, beating CLIP- and Transformer-based baselines while cutting GPU usage by 71%."
      },
      metrics: [["ROUGE-1", "44.71"], ["Recall@0.5", "40.83"], ["GPU usage", "−71%"]]
    }
  ],

  news: [
    { date: "2027-02", text: "Delighted to share that two papers (multimodal-based and federated learning-based) have been accepted to MiTA 2027. Looking forward to presenting them!" },
    { date: "2026-12", text: "Two papers on multimodal and sensor-based healthcare NLP systems have been accepted to BIBM 2026. See you in the conference! 🥳🥳🥳" },
    { date: "2026-10", text: "Joined Hong Kong Goodfield Artificial Intelligence Limited as Chief AI Engineer, leading an AI research team on multimodal sensing for elderly care." },
    { date: "2026-06", text: "LENS (localize-then-summarize) published in Information Processing & Management.", pub: "lens" },
    { date: "2026-06", text: "Two papers on constrained evolutionary optimization in the proceedings of IEEE CEC 2026.", pub: "cec26fuzzy" },
    { date: "2026-04", text: "Climate-risk spillover study of green bonds and energy markets out in Sustainability.", pub: "greenbonds" },
    { date: "2025-12", text: "My PhD thesis on scientific multimodal summarization is now online at Lingnan Digital Commons.", pub: "thesis" },
    { date: "2025-11", text: "MFG-SciSum (co-first author) published online in Information Sciences.", pub: "mfg" },
    { date: "2025-10", text: "Started as a part-time Research Officer at Lingnan University, leading a research team on multimodal sensors." },
    { date: "2025-10", text: "LiteFL (corresponding author) at ICEET 2025: federated learning sized for wearables.", pub: "litefl" },
    { date: "2025-06", text: "Completed my PhD in Data Science at Lingnan University." },
    { date: "2025", text: "Surrogate-assisted EA for equality and inequality constraints published in IEEE TEVC (corresponding author).", pub: "tevc25" },
    { date: "2025-03", text: "Sci-PosterLayout and our poster generation approach published in Pattern Recognition.", pub: "poster" },
    { date: "2025-01", text: "Presented Uni-SciSum at COLING 2025 (Industry Track) in Abu Dhabi.", pub: "coling25" },
    { date: "2024-09", text: "Taught four sections of Generative AI as a full-time lecturer, with a course evaluation of 5.33 (department average 4.95, university 5.28)." },
    { date: "2024-12", text: "SMSMO and CMT-Sum published in Knowledge-Based Systems.", pub: "smsmo" },
    { date: "2024-08", text: "FedLSTMA published in the Journal of Network and Computer Applications.", pub: "jnca24" },
    { date: "2024-06", text: "Homophily graph networks for Airbnb trust at PACIS 2024; tri-objective DE at IEEE CEC 2024.", pub: "pacis24" }
  ],

  /* AI for Kids lessons on the class YouTube channel (Lingnan AI Classes),
     listed on the Projects page. id = the YouTube video id.
     topic: robots · ml · recognition · games · setup · showcase
     text: optional one-liner.
     The two videos shown large (Student feedback, Closing ceremony 2023) are
     cards in projects/index.html. All the others appear under the
     "Show the course lessons" button. */
  lessons: [
    { id: "7bzSbSafX18", date: "2021-09-04", dur: "24:13", topic: "robots", title: "mBot: obstacle avoidance", text: "Program an mBot in mBlock to avoid obstacles with its ultrasonic sensor." },
    { id: "vGVFan4CXrw", date: "2021-09-18", dur: "19:46", topic: "robots", title: "mBot: line follower", summary: true, text: "Make the mBot follow a black line on the map." },
    { id: "KLn_S7OH2Ig", date: "2021-10-30", dur: "25:19", topic: "robots", title: "mBot group project", text: "Groups combine line following with obstacle avoidance.", featured: true },
    { id: "aTmJCDFhjYE", date: "2021-11-20", dur: "14:45", topic: "ml", title: "Zombie Escape, part 1", summary: true, text: "Trapped in a zombie hotel: train a robot to learn where the zombies like to be." },
    { id: "Y0hSH3fM6qo", date: "2021-11-27", dur: "16:47", topic: "ml", title: "Zombie Escape, part 2", text: "Keep training the robot until it knows how the zombies behave." },
    { id: "4yd-7Sj87Ds", date: "2021-12-03", dur: "10:11", topic: "ml", title: "Titanic, part 1", summary: true, text: "Train a model on passenger records to predict who survived." },
    { id: "q2-PKg4MI0Q", date: "2021-12-03", dur: "9:04", topic: "ml", title: "Titanic, part 2", text: "Finish the survival predictor in Python." },
    { id: "fHgWinecVME", date: "2021-12-11", dur: "16:41", topic: "recognition", title: "Rock, paper, scissors, part 1", summary: true, text: "Train your own model to recognise rock, paper and scissors, then play against it." },
    { id: "qmuN-wvarY4", date: "2021-12-18", dur: "15:09", topic: "recognition", title: "Rock, paper, scissors, part 2", text: "Finish the game in mBlock and generate Python code from the blocks." },
    { id: "OcmSI8sG2UY", date: "2022-02-10", dur: "22:49", topic: "recognition", title: "Cognitive Services", text: "Five modules built on pre-trained models, including text to speech." },
    { id: "HeTjfftLUWs", date: "2022-02-10", dur: "18:13", topic: "recognition", title: "Object recognition", summary: true, text: "In groups of five, train a model to recognise yourselves." },
    { id: "gUZdgrLHw0U", date: "2022-02-13", dur: "6:40", topic: "setup", title: "Installing Python on a PC", text: "Step by step, from download to first run." },
    { id: "dbcetxYOWDc", date: "2022-02-14", dur: "2:53", topic: "setup", title: "Installing Python on a Mac", text: "The same, for macOS." },
    { id: "z_yl-vsuaU0", date: "2022-02-15", dur: "21:56", topic: "games", title: "Guess the number", summary: true, text: "A first Python game, using the random library." },
    { id: "y0Vp_6dNUfM", date: "2022-02-15", dur: "18:12", topic: "games", title: "Noughts and crosses", text: "A Python game that learns from how you play.", featured: true },
    { id: "NoL158fTb_o", date: "2022-02-21", dur: "15:32", topic: "recognition", title: "Cats and dogs", text: "Image recognition in Python with a pre-trained TensorFlow model.", featured: true },
    { id: "3SIdIQZ2vw8", date: "2022-03-09", dur: "6:42", topic: "games", title: "How to play Connect 4", text: "The rules, before building the game." },
    { id: "eb0OQN2UgnA", date: "2022-03-11", dur: "15:30", topic: "games", title: "Connect 4, lesson 1", text: "Build the game in Python with NumPy and Pygame." },
    { id: "kYxGsTprA_I", date: "2022-03-15", dur: "3:01", topic: "games", title: "Connect 4 in Discord", text: "Play Connect 4 against the class Discord bot." },
    { id: "4noEvmxZnLI", date: "2022-03-15", dur: "2:10", topic: "games", title: "Guess the number in Discord", text: "Play guess the number with the class Discord bot." },
    { id: "ghNKByh7kwY", date: "2022-03-15", dur: "2:19", topic: "games", title: "Noughts and crosses in Discord", text: "Play noughts and crosses with the class Discord bot." },
    { id: "LnN37wGTmk4", date: "2022-03-16", dur: "3:47", topic: "setup", title: "Signing up for Discord" },
    { id: "kTNFenDmA4c", date: "2022-03-18", dur: "14:28", topic: "games", title: "Connect 4, lesson 2: a minimax bot", text: "Write an AI bot that beats you, using the minimax algorithm.", featured: true },
    { id: "tGDpKrghrCA", date: "2022-03-25", dur: "5:11", topic: "games", title: "Group projects: game development", text: "Download the code, install the libraries and run your game." },
    { id: "zkhbfWVNzqM", date: "2022-04-01", dur: "14:20", topic: "recognition", title: "Group project: image recognition", text: "Groups build image recognition for an everyday problem with pre-trained models." },
    { id: "bxIsorhdOHQ", date: "2022-04-05", dur: "5:32", topic: "showcase", title: "Experience sharing example" },
    { id: "TCDnnMTs0jU", date: "2022-04-05", dur: "7:13", topic: "showcase", title: "Presentation preparation" },
    { id: "LWF6_2EZH-Q", date: "2022-04-17", dur: "2:20", topic: "games", title: "All games" },
    { id: "y-sr2qrjzG8", date: "2023-03-24", dur: "11:09", topic: "showcase", title: "Student feedback", featured: true },
    { id: "qk1bfNT_AaI", date: "2023-06-12", dur: "3:55", topic: "showcase", title: "Closing ceremony 2023", text: "The closing ceremony of Mastering AI Skills through Gamification.", featured: true }
  ]
};
