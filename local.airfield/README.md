# Airfield Graphics 0.1.1

A local graphics preview for DROPNAUTS on Steam build 27638004. It adds original Blender fittings, running lights, hull paint, panel seams and reflective windows to the existing aircraft. Port Freight 0.8.2 adds two more subjects to the viewer.

| Model | Look for |
| --- | --- |
| Albatross | Ivory and orange panels, turquoise fan collars and dorsal service rails |
| Mule | Slate hull with orange load markings, corner winches and work lights |
| Kestrel | Teal landing gear housings, turbine rims and a forward sensor array |
| Bulk Warehouse | Guarded roof fans, coolant lines, access ladders and color-coded loading bays |

## Try it

1. Choose **Mods → Open mods folder**, then close the game. Extract the ZIP there so that the manifest is at `local.airfield/mod.json`.
2. For all four models, enable **Port Freight 0.8.2** first. Enable **Airfield Graphics** after it, allow **Run Code** for the enabled mods and choose **Reload mods**. The Mule and Kestrel are available without Port Freight.
3. On the megaship, open **Trade → Graphics**. Choose a model. Drag or use the arrow keys to rotate and scroll to zoom. **Compare** shows identical angles, **Full view** fills the window and **Night** changes the lighting in the viewer.
4. Choose a quality level. **Original** restores the original finish and hides this mod’s fittings. **Enhanced** adds paintwork, detail meshes and marker lights. **Ultra** also adds reflected light and lamp halos. **Alt+G** cycles levels in a tactical scene. Quality starts at Ultra on a fresh launch.

## Scope and compatibility

The details appear on supported aircraft at the megaship and on the surface, and on completed Bulk Warehouses. The new viewer is separate from Port Freight’s cargo dialog. Only the viewer changes the inspection lighting. In a campaign, weather, visibility, sunlight and zoom affect what you see.

The mod uses the game’s JavaScript and WebGL renderer. Some renderer hooks and module paths are specific to this Steam build. If an update breaks the visuals, disable Airfield Graphics and reload mods. Keep the base game and Port Freight installed as usual.

There are no gameplay table changes, saved settings or added campaign fields. Use a separate campaign while trying the preview. This build awaits single-player and co-op verification. Players testing co-op should use identical mods, versions and load order and allow the same scripts.

The four bundled GLBs contain add-on details only. The underlying aircraft, building and textures come from the installed game and Port Freight at runtime.

