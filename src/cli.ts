#!/usr/bin/env node
import { resolve } from "node:path";
import { parseArgs } from "node:util";
import { init } from "./command/init.command";
import { status } from "./command/status.command";
import { update } from "./command/update.command";
import { TEMPLATE_CHANNELS } from "./constant/template.constant";
import { TemplateChannel } from "./types/template.type";

const USAGE = `Usage:
  create-xpilot-prism-app init [directory] [--channel <alpha|beta|stable>]
      Add the Xpilot Prism application template to a folder (default: current folder, stable channel).

  create-xpilot-prism-app status [--channel <alpha|beta|stable>]
      Show the template version of the current folder and the latest release. Changes nothing.

  create-xpilot-prism-app update [--channel <alpha|beta|stable>]
      Bring the template in the current folder to the latest release, keeping your changes.
      Run at the repository root with a clean work tree. Without --channel, the channel of the current version is used.
      Exits with 1 when conflicts need to be resolved.`;

function isChannel(value: string): value is TemplateChannel {
  return TEMPLATE_CHANNELS.some((channel) => channel === value);
}

/** 명령을 실행하고 종료 코드를 돌려준다. 0 은 성공, 1 은 충돌이 남았거나 실패, 2 는 잘못된 사용법이다. */
function main(argv: string[]): number {
  const { values, positionals } = parseArgs({
    args: argv,
    allowPositionals: true,
    options: {
      channel: { type: "string" },
      help: { type: "boolean", short: "h" },
    },
  });
  const [command, directory] = positionals;
  if (values.help || !command) {
    console.log(USAGE);
    return values.help ? 0 : 2;
  }
  if (values.channel !== undefined && !isChannel(values.channel)) {
    console.error(
      `Unknown channel "${values.channel}". Use one of: ${TEMPLATE_CHANNELS.join(", ")}.`,
    );
    return 2;
  }

  if (command === "init") {
    console.log(init(resolve(directory ?? "."), values.channel ?? "stable"));
    return 0;
  }
  if (command === "status") {
    console.log(status(process.cwd(), values.channel));
    return 0;
  }
  if (command === "update") {
    const result = update(process.cwd(), values.channel);
    console.log(result.message);
    return result.hasConflict ? 1 : 0;
  }
  console.error(`Unknown command "${command}".\n\n${USAGE}`);
  return 2;
}

try {
  process.exitCode = main(process.argv.slice(2));
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
}
