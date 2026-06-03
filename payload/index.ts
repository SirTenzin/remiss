/// <reference lib="dom" />
import { mount } from "./host";
import { loadPlugins } from "./load-plugins";

const HOST_VERSION = "0.2.0";

void mount(loadPlugins(), HOST_VERSION);
