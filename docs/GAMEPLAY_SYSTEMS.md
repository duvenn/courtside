# Courtside gameplay and animation reference

Last updated: 2026-12-02

This document records the reference research behind the current practice-court rebuild. Courtside uses the reference games as design guidance; its code, geometry, timing curves and animation poses are original implementations.

## Reference findings

### NBA 2K27

The official 2K27 gameplay report describes more than 7,000 new ProPLAY animations, 29 individually decoupled dribble movement slots, a Dynamic Layup Engine, a logic-driven Dunk Meter, redesigned defensive cutoffs and an overhauled shot-contest system.

Sources:
- 2K Newsroom, “NBA 2K27: Gameplay Unleashes Complete On-Court Control in a Balanced Two-Way Era” (2026-08-18): https://newsroom.2k.com/news/nbar-2k27-gameplay-unleashes-complete-on-court-control-in-a-balanced-two-way-era

Design translation for Courtside:
- Separate the ball-handler's locomotion, ball-hand/transfer, dribble move, gather, jump, and release layers so they can blend instead of behaving like a single canned animation.
- Resolve dribble moves from ball hand, movement direction, speed/sprint state, and recent input sequence.
- Keep gather/release timing separate from movement tempo, so a well-timed release can still be off-balance.
- Make layup and dunk outcomes depend on the drive path and approach, not just an isolated button press.

### Practical Basketball

The Practical Basketball reference documents context-dependent moves across PC, Xbox and PS5. The same input can mean a hesi, crossover, layup, pump fake, or finish depending on ball hand, direction, sprint modifier and court position. Its guide lists stationary move chains, D-pad and right-stick controller sequences, and RT/R2-modified explosive moves.

Examples from the current documented guide:
- PC: hold E for a shot, tap E for a pump fake, hold E while driving for a layup, Shift + Space for a driving dunk, hold Space for a standing dunk.
- PC stationary dribble keys include C/Z hand-dependent hesitations and crossovers, X stepback/snatchback, V half-spin/Shammgod, and chained behind-the-back, tween and spin sequences.
- Xbox/PS5: left stick for movement; RT/R2 for sprint/explosive modifiers; X/Square for shooting; Y/Triangle for finishing; controller dribbles use D-pad sequences and right-stick gestures.

Sources:
- Practical Basketball Controls, updated 2026-08-10: https://practicalbasketball.org/guides/controls/
- Practical Basketball Moves Guide: https://practicalbasketball.org/guides/moves/

### Motion Basketball

The public Roblox listing for Motion Basketball (listed as “Mixamo TestPlace” by Motion Basketball) states that the game is heavily based on 2K, recommends a controller, lists PC and Xbox support in that listing, and mentions Curry Slide and changed misdirection controls. The listing does not publish a complete current button map, so Courtside does not claim to reproduce Motion's hidden control bindings.

Source:
- Roblox, “Mixamo TestPlace”, by Motion Basketball: https://www.roblox.com/games/14077462622/Mixamo-TestPlace

### Player and equipment assets

The project uses Vinish.dev's CC BY 4.0 rigged basketball player and basketball equipment assets. The athlete asset exposes a compact humanoid rig with Idle, Walk and Run clips. Courtside adds face details, selectable hair, socks, jersey numbers and kit recoloring to the rig.

Sources:
- Vinish.dev athlete pack: https://models.vinish.dev/athletes
- Vinish.dev basketball assets: https://models.vinish.dev/sports

## Courtside implementation

### Player rig and visuals

- GLB athlete rig is scaled into the practice-court world.
- Idle/Walk/Run clips are blended through Three.js AnimationMixer.
- An additive procedural pose layer handles dribbling, crossovers, hesis, stepbacks, spins, cuts, jump gathers, shots, passes, layups and dunks.
- Face features and selectable hair styles attach to the head bone.
- Jersey numbers attach to the chest bone; socks fit the leg/foot pivots; kit colors are independently customizable.
- Full 3D is kept for the featured player and live court. Compact menu previews are captured as static images and their WebGL renderers are released to reduce GPU/context usage.

### Ball handling

- The active dribble hand is explicit state.
- Move inputs are interpreted using the ball hand and recent move history.
- Crossovers interpolate the ball across the player's body; chained inputs can interrupt an in-flight transfer without resetting to the original hand.
- Ball position is blended toward the active hand bone during normal control and follows independent paths for behind-the-back, tween, Shammgod, spin, hesi, Curry Slide and misdirection variants.
- Sprint/modifier inputs add an acceleration window to selected escape moves.

### Shooting and finishing

- Holding the shoot input begins a gather; releasing launches the ball.
- Very short taps become pump fakes.
- A drive toward the basket can turn the same hold-to-shoot action into a layup gather.
- Standing and driving dunk attempts have their own approach conditions and jump pose.
- Release timing and footwork/approach tempo are evaluated separately.
- The ball uses ballistic flight, backboard response, 3D rim contact, net contact and loose-ball recovery.
- The court score distinguishes two- and three-point makes by release position.

### Input

- Keyboard: WASD / Shift for movement and burst; C/Z/X/V move sequences; hold E to shoot; F to finish; Q pass; G protect; H switch hand.
- Controller: left stick movement, RT/R2 sprint, D-pad and right-stick move sequences, A/Cross pass, X/Square hold-to-shoot, Y/Triangle finish, B/Circle protect, LB/L1 switch hand and RB/R1 size-up.
- Touch: left movement stick, right dribble-flick stick and contextual action buttons.

## Current limitations and test requirements

This is a playable practice-court prototype, not a full NBA 2K or Practical replacement. The current scene is a solo practice environment: it does not yet have defensive AI, teammate AI, online multiplayer, complete game rules, or a calibrated simulation of all real ball/rim forces. The rig's custom dribble/finish poses are procedural approximations layered over the asset's Idle/Walk/Run clips; they are not ProPLAY or professional motion-capture clips.

GitHub Actions verifies the Vite build and downloads/validates the GLB asset files. It does not prove the visuals are correct on every screen, or that keyboard, touch and gamepad timing has been hardware-tested. Those still require live playtesting on desktop and phone/controller hardware.
