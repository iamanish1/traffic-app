import path from "node:path";
import fs from "node:fs";

import YAML from "yamljs";

const swaggerPath = path.resolve(__dirname, "../../docs/swagger.yaml");

export const swaggerDocument = fs.existsSync(swaggerPath)
  ? YAML.load(swaggerPath)
  : {
      openapi: "3.0.0",
      info: {
        title: "IntelliFlow AI API",
        version: "1.0.0",
        description: "API documentation for IntelliFlow AI – Smart Traffic Management System",
      },
    };


