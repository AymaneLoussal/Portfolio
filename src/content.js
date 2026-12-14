// Project cards and dialogs share these records.
window.portfolioContent = {
  projects: [
    {
      id: "toolshare",
      name: "ToolShare",
      heading: "Industrial Equipment Management",
      category: "Full-stack engineering",
      description:
        "Industrial equipment management REST API and React frontend.",
      stack: [
        "Node.js",
        "Express.js",
        "MongoDB",
        "Docker",
        "React",
        "Axios",
        "Vite",
      ],
      overview:
        "A project organizing equipment availability through a REST API and React frontend.",
      context:
        "Equipment availability and reservations need a clear, shared interface.",
      architecture:
        "The React client consumes the Express API; MongoDB stores data and Docker packages the backend.",
      focus: "Equipment catalogue · Authentication · API integration",
      diagram: ["React / Vite", "Express API", "MongoDB"],
      note: "The dashboard image is a design concept, not an application screenshot.",
      repository: "",
      liveDemo: "https://toolshare-app-rho.vercel.app",
      screenshots: [
        {
          src: "assets/ToolShare/toolshare-dashboard.webp",
          title: "Dashboard design concept",
          showcase: "Dashboard concept",
          alt: "ToolShare dashboard interface concept",
          width: 1440,
          height: 1080,
          subtitle: "ToolShare / Dashboard design concept",
        },
      ],
      caseStudy: {
        problem: "Centralizing equipment availability and reservations.",
        built: "REST API and React equipment interface.",
        learned: "JWT, role-based access and API integration.",
      },
    },
    {
      id: "ftmball",
      name: "FTMBALL",
      heading: "Football Team Management Platform",
      category: "Full-stack web application",
      description: "Team management · Match scheduling · Team and private chat",
      stack: ["Laravel / PHP", "Blade", "Tailwind CSS", "SQLite"],
      overview:
        "FTMBALL is a full-stack football management application built with Laravel. It brings team organization, invitations, match and training scheduling, formations, and conversations into one application.",
      context:
        "Coaches and players need a shared place to organize teams and memberships, prepare matches and training sessions, and communicate.",
      contribution:
        "Full-stack development of a football team management application using Laravel, Blade, Tailwind CSS, and SQLite.",
      architecture:
        "Laravel / PHP powers the application, Blade renders the views, Tailwind CSS styles the interface, and SQLite stores application data.",
      focus:
        "Authentication and role-based access; coach and player dashboards; team and membership management; player invitations; match and training management; football formations; team and private chat; profile management.",
      diagram: [],
      screenshots: [
        {
          src: "assets/ftmball/chat.png",
          title: "Chat",
          showcase: "Team communication",
          alt: "FTMBALL team chat and private conversations with no conversation selected",
          width: 1515,
          height: 768,
        },
        {
          src: "assets/ftmball/edit-profile.png",
          title: "Edit Profile",
          showcase: "Player profile",
          alt: "FTMBALL profile editor showing avatar upload, name and email fields",
          width: 1524,
          height: 768,
        },
        {
          src: "assets/ftmball/matches-empty.png",
          title: "Matches - empty state",
          showcase: "Matches / empty state",
          alt: "FTMBALL Matches screen displaying No matches yet",
          width: 1515,
          height: 768,
        },
      ],
      note: "Real application screenshots supplied by the developer. The Matches screen shows an empty state. My Teams screenshot is not yet available.",
      repository: "",
      liveDemo: "https://ftmball-git-oi.dockhosting.cloud",
      caseStudy: {
        problem: "Simplifying football team organization.",
        built: "Teams, invitations, scheduling and chat.",
        learned: "Laravel policies, relationships and testing.",
      },
    },
    {
      id: "linkup",
      name: "LinkUp",
      heading: "Social Networking Platform",
      category: "Social application",
      description:
        "A Laravel social application for sharing posts and connecting with people.",
      stack: ["Laravel", "PHP", "Blade"],
      overview:
        "LinkUp brings posts, profiles, and social connections into a Laravel application.",
      context:
        "Organizing social interactions around people and the content they share.",
      architecture:
        "Laravel routes connect to controllers and Eloquent models. The post controller validates text and optional images, stores uploads on the public disk, and applies authorization checks to post edits and deletions.",
      focus: "Posts & image uploads · Profiles · Social connections",
      diagram: ["Blade views", "Controllers", "Eloquent models"],
      repository: "https://github.com/AymaneLoussal/linkup",
      liveDemo: "",
      note: "Source reviewed: composer.json, routes/web.php, and PostController.php. Routes also cover friend requests, likes, comments, and a feed. This is a source review, not a production or security certification; individual contribution boundaries are not documented. No WebSocket or Reverb claim is made. The dashboard image is a design concept, not an application screenshot.",
      screenshotTodo: "",
      caseStudy: {
        problem: "Connecting people through shared content.",
        built: "Posts, profiles and social interactions.",
        learned: "Laravel MVC, Eloquent and authorization.",
      },
    },
    {
      id: "factorypulse",
      name: "FactoryPulse",
      heading: "Industrial Machine Monitoring Platform",
      category: "Industrial application",
      description: "Industrial Machine Monitoring Platform",
      overview:
        "Monitor machine availability and production across the factory floor.",
      context:
        "Monitor machine availability and production across the factory floor.",
      architecture:
        "React reads the machine dataset and manages filters and status changes in application state.",
      focus: "Machine search, filtering and status management.",
      stack: ["React"],
      diagram: [],
      note: "Application captures with the bundled machine dataset.",
      screenshots: [
        {
          src: "assets/factorypulse/dashboard.png",
          title: "Machine availability",
          showcase: "Machine availability",
          alt: "Dashboard reporting eight machines, four running and two broken",
          width: 1400,
          height: 900,
          subtitle: "FactoryPulse / Application screen",
        },
        {
          src: "assets/factorypulse/machines.png",
          title: "Machine management",
          showcase: "Machine management",
          alt: "Machine list showing zones, daily production and editable statuses",
          width: 1400,
          height: 900,
          subtitle: "FactoryPulse / Application screen",
        },
        {
          src: "assets/factorypulse/status.png",
          title: "Fault filtering",
          showcase: "Fault filtering",
          alt: "Machine list filtered to two broken machines",
          width: 1400,
          height: 900,
          subtitle: "FactoryPulse / Application screen",
        },
      ],
      repository: "",
      liveDemo: "",
      caseStudy: {
        problem: "Monitoring industrial machine availability.",
        built: "React dashboard, filters and status updates.",
        learned: "Shared state, components and React testing.",
      },
    },
    {
      id: "factoryflow",
      name: "FactoryFlow",
      heading: "Industrial Production & Inventory Management",
      category: "Industrial application",
      description: "Industrial Production & Inventory Management",
      overview:
        "Track raw materials, stock levels and manufacturing orders across the factory.",
      context:
        "Track raw materials, stock levels and manufacturing orders across the factory.",
      architecture: "A React frontend connects to the FactoryFlow REST API.",
      focus: "Inventory and multi-product manufacturing orders.",
      stack: ["React", "REST API"],
      diagram: [],
      note: "Application captures with acceptance-test data.",
      screenshots: [
        {
          src: "assets/factoryflow/admin-dashboard.png",
          title: "Production overview",
          showcase: "Production overview",
          alt: "Administrator dashboard with stock alerts, material counts and manufacturing order status",
          width: 1440,
          height: 1000,
          subtitle: "FactoryFlow / Application screen",
        },
        {
          src: "assets/factoryflow/operator-dashboard.png",
          title: "Operator workspace",
          showcase: "Operator workspace",
          alt: "FactoryFlow operator dashboard in the acceptance environment",
          width: 1440,
          height: 1000,
          subtitle: "FactoryFlow / Application screen",
        },
      ],
      repository: "",
      liveDemo: "",
      caseStudy: {
        problem: "Managing inventory and manufacturing orders.",
        built: "React interfaces connected to a REST API.",
        learned: "API integration and role-based interfaces.",
      },
    },
    {
      "id": "aetherion",
      "name": "AETHERION",
      "heading": "Fantasy Trading Card Game",
      "category": "First JavaScript project",
      "description": "My first JavaScript project — a fantasy card game with a marketplace, collection and tactical battles.",
      "stack": [
        "JavaScript",
        "HTML",
        "CSS",
        "LocalStorage"
      ],
      "overview": "AETHERION was the first project I worked on with JavaScript. I started by building a fantasy card collection and battle game, then revisited it to improve the interface and game mechanics.",
      "context": "My introduction to building interactive applications with vanilla JavaScript.",
      "architecture": "HTML and CSS render the interface; JavaScript handles card interactions, market actions and battle state; LocalStorage persists the collection.",
      "focus": "Card collection · Marketplace · Turn-based combat · DOM interactions",
      "diagram": [
        "HTML / CSS",
        "JavaScript",
        "LocalStorage"
      ],
      "note": "Illustrated project cover, not a gameplay screenshot. The latest tactical combat and animation upgrade is in a separate pull request.",
      "repository": "https://github.com/AymaneLoussal/AETHERION",
      "liveDemo": "https://aetherion-mauve.vercel.app",
      "screenshots": [
        {
          "src": "assets/aetherion/cover.svg",
          "title": "AETHERION cover illustration",
          "showcase": "Project cover",
          "alt": "Illustrated AETHERION fantasy card game cover with gold card silhouettes",
          "width": 1440,
          "height": 1000
        }
      ],
      "caseStudy": {
        "problem": "Learning to build an interactive game from scratch.",
        "built": "Card market, collection, and turn-based battles.",
        "learned": "JavaScript fundamentals, DOM events, game state and LocalStorage."
      }
    },
  ],
  gallery: [
    {
      src: "assets/modeling-01.jpg",
      title: "Fire & contemplation",
      subtitle: "Light, shadow, presence",
      alt: "Aymane holding an open book lit by flames in an amber-toned portrait",
      width: 403,
      height: 512,
    },
    {
      src: "assets/modeling-02.jpg",
      title: "Quiet confidence",
      subtitle: "A study in monochrome",
      alt: "Aymane wearing a black blazer against a gray studio background",
      width: 341,
      height: 512,
    },
    {
      src: "assets/modeling-03.jpg",
      title: "The midnight reading",
      subtitle: "Smoke & solitude",
      alt: "Aymane reading beside an old television in warm amber light",
      width: 512,
      height: 336,
    },
    {
      src: "assets/modeling-04.jpg",
      title: "Off the air",
      subtitle: "The portrait archive",
      alt: "Aymane leaning beside a vintage television in a softly lit room",
      width: 512,
      height: 315,
    },
    {
      src: "assets/modeling-beach.jpeg",
      title: "Another character",
      subtitle: "Movement & expression",
      alt: "Aymane in black clothing suspended mid-jump above the beach with waves and a cloudy sky behind him",
      width: 768,
      height: 1152,
    },
  ],
};
