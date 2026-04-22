export interface Recipe {
  id: string;
  name: string;
  description: string;
  command: string;
  category: string;
}

export const RECIPES: Recipe[] = [
  { id: "onboard", name: "Onboard", description: "Run the initial setup wizard", command: "openclaw onboard", category: "Getting Started" },
  { id: "doctor", name: "Doctor", description: "Diagnose configuration issues", command: "openclaw doctor", category: "Getting Started" },
  { id: "status", name: "Status", description: "Check gateway status", command: "openclaw status", category: "Getting Started" },
  { id: "health", name: "Health", description: "Run health check", command: "openclaw health", category: "Getting Started" },
  { id: "security-audit", name: "Security Audit", description: "Deep security scan", command: "openclaw security audit --deep", category: "Security" },
  { id: "agents-list", name: "List Agents", description: "Show all configured agents", command: "openclaw agents list", category: "Agents" },
  { id: "agents-add", name: "Add Agent", description: "Create a new agent", command: "openclaw agents add <name>", category: "Agents" },
  { id: "devices-list", name: "List Devices", description: "Show connected devices", command: "openclaw devices list", category: "Devices" },
  { id: "devices-approve", name: "Approve Device", description: "Approve a pending device", command: "openclaw devices approve <requestId>", category: "Devices" },
  { id: "cron", name: "Cron Jobs", description: "Manage scheduled tasks", command: "openclaw cron", category: "Automation" },
  { id: "browser-status", name: "Browser Status", description: "Check browser profile", command: "openclaw browser --browser-profile openclaw status", category: "Browser" },
];

export const CATEGORIES = ["All", ...Array.from(new Set(RECIPES.map((r) => r.category)))];
