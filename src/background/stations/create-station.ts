import type { StationKind } from "../station-kinds";
import { createClipboard } from "./clipboard";
import { createGraphicsCard } from "./graphics-card";
import { createLanguageModel } from "./language-model";
import { createLaunch } from "./launch";
import { createServers } from "./servers";
import type { Station } from "./station";
import { createTraffic } from "./traffic";
import { createVideoQuestions } from "./video-questions";
import { createVisualTesting } from "./visual-testing";
import { createWebsite } from "./website";

const BUILDERS: Record<StationKind, () => Station> = {
  "visual-testing": createVisualTesting,
  servers: createServers,
  "graphics-card": createGraphicsCard,
  clipboard: createClipboard,
  "video-questions": createVideoQuestions,
  traffic: createTraffic,
  website: createWebsite,
  "language-model": createLanguageModel,
  launch: createLaunch,
};

export function createStation(kind: StationKind): Station {
  return BUILDERS[kind]();
}
