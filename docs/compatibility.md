# API and source compatibility

## Host API

The minimum editor version is 131330 (2.1.2). The production bundles use ECMAScript 5.1 with locally embedded modules and run offline. No audio ingestion, network, shell, licensing, voicebank or synthesis internals are used. [Scripting manual](https://resource.dreamtonics.com/scripting/) · [2.1.2 announcement](https://dreamtonics.com/synthesizer-v-studio-2-1-2-final-update/)

| Workflow | Documented API used |
| --- | --- |
| Native panel | `getClientInfo` with `type: "SidePanelSection"`, `getSidePanelSectionState`, `SV.create("WidgetValue")` and value-change callbacks. Forms use `SV.showCustomDialogAsync`, with inline widgets and `SV.refreshSidePanel` as a fallback. |
| Modal fallback | Separate script with `main`, `SV.showCustomDialog` and `SV.finish`. Both builds target 2.1.2 or newer because they use 2.1.2 project and note metadata. |
| Existing notes | `SV.getMainEditor`, `getCurrentGroup`, `getSelection().getSelectedNotes()`, and `Note.setLyrics`, `setLanguageOverride` and `setPhonemes`. Conversion leaves other attributes untouched and has no need to call `Note.setAttributes`. |
| Melody | `SV.getPlayback().getPlayhead()` is in seconds. The project `TimeAxis` provides blick conversion, tempo and meter. Detached `Note`, `NoteGroup` and `NoteGroupReference` objects are populated, registered with the project and attached to the track. |
| Persistence and undo | `setScriptData` stores namespaced JSON-serializable project dictionary and per-note metadata. `Project.newUndoRecord` groups an application. Conversion and phrase edits restore changed fields on failure. |
| Host phoneme inspection | `SV.getPhonemesForGroup` and `SV.getComputedAttributesForGroup` receive a group reference. Both can return empty results while synthesis is pending. |

[Panel API](https://resource.dreamtonics.com/scripting/tutorial-Custom%20Side%20Panel%20Sections.html) · [Dialog API](https://resource.dreamtonics.com/scripting/tutorial-Custom%20Dialogs.html) · [SV reference](https://resource.dreamtonics.com/scripting/SV.html) · [Note reference](https://resource.dreamtonics.com/scripting/Note.html) · [TimeAxis](https://resource.dreamtonics.com/scripting/TimeAxis.html) · [Notes and groups](https://resource.dreamtonics.com/scripting/NoteGroupReference.html) · [Project](https://resource.dreamtonics.com/scripting/Project.html) · [Metadata](https://resource.dreamtonics.com/scripting/ScriptableNestedObject.html)

The host rejected notes added directly to the track’s main group. The generator therefore creates an independent named group, which also keeps the resulting notes together in the arrangement. In the host test, a side-panel callback could open the asynchronous custom dialog, while the synchronous method was unavailable in that context. Both findings were observed on 2.3.0.

Starting with Studio 2.3.0, the script writes Dreamtonics’ newer simplified language-specific symbols. Use the normal language-specific phoneset in the Notes panel. The 2.1.2 mapping uses the older symbols. Single-inventory phoneme sequences are used on both paths. [2.3.0 release](https://dreamtonics.com/synthesizer-v-studio-2-pro-2-3-0-update-and-improvements/) · [Dreamtonics symbol migration tables](https://resource.dreamtonics.com/sv230b1_phoneme_changes.html)

## Research and licenses

| Repository | Availability and integration |
| --- | --- |
| [Dreamtonics/svstudio-scripts](https://github.com/Dreamtonics/svstudio-scripts) | Public, Apache-2.0. Used as a reference for script metadata and custom form behavior. |
| [honki-bobo/synthv_translator](https://github.com/honki-bobo/synthv_translator) | Public, MIT. Reviewed its separation of language analysis and mapping tables. |
| [gaf1990/synthv-to-language-phoneme-plugin](https://github.com/gaf1990/synthv-to-language-phoneme-plugin) | Public. No license file was visible during review. Reviewed its separation of conversion rules and symbol mappings. |

The project uses original implementation code and small project-authored dictionaries, with no third-party source code bundled. Thai rules were checked against published orthographic and tone descriptions. [Royal Society of Thailand paper](https://www.orst.go.th/FILEROOM/CABROYINWEB/DRAWER004/GENERAL/DATA0005/00005289.PDF) · [Chulalongkorn University proceedings](https://www.arts.chula.ac.th/~ling/paclic28/program/pdf/318.pdf)
