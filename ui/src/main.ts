import { mount } from "svelte";
import "./ds/ds.css";
import App from "./App.svelte";
import { installPress } from "./ds/press";

installPress();
mount(App, { target: document.getElementById("app")! });
