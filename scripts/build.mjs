import { readdirSync } from "node:fs";

const required = ["apps/api/src", "apps/web/src", "packages/domain/src", "packages/contracts/src"];
for (const path of required) {
  readdirSync(path);
}

console.log("build placeholder passed: workspace structure is present");
