import { readdirSync } from "node:fs";

const required = ["apps", "packages", "tests"];
for (const path of required) {
  readdirSync(path);
}

console.log("typecheck placeholder passed: workspace structure is present");
