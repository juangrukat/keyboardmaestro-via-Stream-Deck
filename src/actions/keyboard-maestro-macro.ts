import { action, KeyDownEvent, SingletonAction, WillAppearEvent, SendToPluginEvent, DidReceiveSettingsEvent, streamDeck } from "@elgato/streamdeck";
import { JsonValue } from "@elgato/utils";
import { exec } from "child_process";

/**
 * An action class that triggers Keyboard Maestro macros with optional parameters.
 */
@action({ UUID: "com.kat.keyboardmaestro-kat.macro" })
export class KeyboardMaestroMacro extends SingletonAction<KeyboardMaestroMacroSettings> {
	/**
	 * The {@link SingletonAction.onWillAppear} event is useful for setting the visual representation of an action when it becomes visible.
	 */
	override onWillAppear(ev: WillAppearEvent<KeyboardMaestroMacroSettings>): void | Promise<void> {
		return this.updateTitle(ev.action, ev.payload.settings);
	}

	/**
	 * Handles settings changes and updates the button title accordingly.
	 */
	override onDidReceiveSettings(ev: DidReceiveSettingsEvent<KeyboardMaestroMacroSettings>): void | Promise<void> {
		return this.updateTitle(ev.action, ev.payload.settings);
	}

	/**
	 * Updates the Stream Deck button title based on the current settings.
	 */
	private updateTitle(action: any, settings: KeyboardMaestroMacroSettings): void | Promise<void> {
		if (settings.label) {
			return action.setTitle(settings.label);
		} else if (settings.uid) {
			return action.setTitle("Macro");
		} else {
			return action.setTitle("Select Macro");
		}
	}

	/**
	 * Handles the {@link SingletonAction.onSendToPlugin} event, which is sent by the Property Inspector when requesting macro data.
	 */
	override onSendToPlugin(ev: SendToPluginEvent<SendToPluginPayload, KeyboardMaestroMacroSettings>): void {
		streamDeck.logger.info(`KeyboardMaestroMacro: onSendToPlugin received ${JSON.stringify(ev.payload)}`);
		const { msg } = ev.payload;

		if (msg === 'refreshmacrolist') {
			streamDeck.logger.info('KeyboardMaestroMacro: Refreshing macro list via JSON stream');
			this.refreshMacroList(ev);
		}
	}

	/**
	 * Refreshes the Keyboard Maestro macro list by querying the Keyboard Maestro application and expecting JSON output.
	 */
	private async refreshMacroList(ev: SendToPluginEvent<JsonValue, KeyboardMaestroMacroSettings>): Promise<void> {
		try {
			// AppleScript to generate JSON directly. Unix philosophy: Text stream in, Text stream (JSON) out.
			// We use `quoted form of` in AppleScript usually, but here we are building a JSON string manually to avoid 3rd party deps.
			// Ideally we rely on KM's engine if it had a JSON CLI, but osascript is the bridge.
			const cmd = `osascript -e '
				tell application "Keyboard Maestro"
					set macroList to {}
					repeat with aMacro in macros
						set mName to name of aMacro
						set mUid to id of aMacro
						copy {name:mName, uid:mUid} to end of macroList
					end repeat
				end tell
				
				-- Manual JSON construction in AppleScript can be messy, but let use system events or just simple string concatenation if possible.
				-- A safer bet for "Unix Philosophy" is to just output lines and have JS parse, OR use JXA (JavaScript for Automation).
				-- JXA is perfect here because it works natively with JSON.stringify.
			'`;

			// Switching to JXA for cleaner JSON output
			const jxaCmd = `osascript -l JavaScript -e '
				const km = Application("Keyboard Maestro");
				const macros = km.macros();
				const output = macros.map(m => ({
					name: m.name(),
					uid: m.id()
				}));
				JSON.stringify(output);
			'`;

			exec(jxaCmd, (error: any, stdout: string, stderr: string) => {
				if (error) {
					streamDeck.logger.error(`Error refreshing macro list: ${error}`);
					streamDeck.logger.error(`stderr: ${stderr}`);
					streamDeck.ui.sendToPropertyInspector({ groups: [] });
					return;
				}

				try {
					const cleanOutput = stdout.trim();
					streamDeck.logger.debug(`JXA Output length: ${cleanOutput.length}`);

					const macros = JSON.parse(cleanOutput);

					// Format for Property Inspector
					const group = {
						name: "All Macros",
						macros: macros.map((m: any) => ({
							name: m.name,
							uid: m.uid,
							modificationDate: Date.now()
						}))
					};

					streamDeck.ui.sendToPropertyInspector({ groups: [group] });
					streamDeck.logger.info(`Successfully parsed ${macros.length} macros`);

				} catch (parseError) {
					streamDeck.logger.error(`Error parsing JSON macro list: ${parseError}`);
					streamDeck.logger.debug(`Raw output: ${stdout}`);
					streamDeck.ui.sendToPropertyInspector({ groups: [] });
				}
			});
		} catch (error) {
			streamDeck.logger.error(`Error in refreshMacroList: ${error}`);
			streamDeck.ui.sendToPropertyInspector({ groups: [] });
		}
	}

	/**
	 * Listens for the {@link SingletonAction.onKeyDown} event which is emitted by Stream Deck when an action is pressed.
	 */
	override async onKeyDown(ev: KeyDownEvent<KeyboardMaestroMacroSettings>): Promise<void> {
		const { settings } = ev.payload;
		streamDeck.logger.debug(`onKeyDown: UID='${settings.uid}' Label='${settings.label}'`);

		if (!settings.uid || settings.uid.trim() === "") {
			streamDeck.logger.warn(`onKeyDown: Missing UID. Value is: "${settings.uid}". Showing ALERT.`);
			await ev.action.showAlert();
			return;
		}

		try {
			//Escape quotes in param to avoid syntax errors
			const param = settings.param ? settings.param.replace(/\\/g, "\\\\").replace(/"/g, '\\"') : "";

			let script: string;
			if (param) {
				script = `try { Application("Keyboard Maestro Engine").doScript("${settings.uid}", { withParameter: "${param}" }); } catch(headings) { throw new Error(headings); }`;
			} else {
				script = `try { Application("Keyboard Maestro Engine").doScript("${settings.uid}"); } catch(e) { throw new Error(e); }`;
			}

			const cmd = `osascript -l JavaScript -e '${script}'`;

			exec(cmd, (error: any, stdout: string, stderr: string) => {
				if (error) {
					streamDeck.logger.error(`onKeyDown Exec Error: ${error.message}`);
					streamDeck.logger.error(`Stderr: ${stderr}`);
					ev.action.showAlert();
					return;
				}

				if (stderr) {
					streamDeck.logger.warn(`onKeyDown Stderr (Non-fatal?): ${stderr}`);
				}

				// Success
				streamDeck.logger.info(`Triggered: ${settings.uid}`);
				// Explicitly do NOT call showOk() if we want it to be silent, 
				// but usually showOk() gives the checkmark. 
				// If the user presses the button and it works, checkmark is good.
				// The issue is checkmark when it FAILS.
				ev.action.showOk();
			});
		} catch (error) {
			streamDeck.logger.error(`onKeyDown Unexpected: ${error}`);
			await ev.action.showAlert();
		}
	}
}

/**
 * Settings for {@link KeyboardMaestroMacro}.
 */
type KeyboardMaestroMacroSettings = {
	/**
	 * The unique identifier of the selected Keyboard Maestro macro.
	 */
	uid?: string;

	/**
	 * The display name of the selected macro.
	 */
	label?: string;

	/**
	 * Optional parameter to pass to the macro.
	 */
	param?: string;
};

/**
 * Payload sent from Property Inspector to plugin.
 */
type SendToPluginPayload = {
	msg: string;
};
