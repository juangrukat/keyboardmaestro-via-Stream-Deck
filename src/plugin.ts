import streamDeck from "@elgato/streamdeck";
import { KeyboardMaestroMacro } from "./actions/keyboard-maestro-macro";

// Set the log level for debugging.
streamDeck.logger.setLevel("info");

// Log a message to confirm the plugin is starting.
streamDeck.logger.info("Plugin starting up...");

// Register the action.
streamDeck.actions.registerAction(new KeyboardMaestroMacro());

// Connect to the Stream Deck.
streamDeck.connect();
