import * as THREE from 'three';
import {
  createTouchdownBear,
  createBikeModel,
  createCarModel,
  createTcatBusModel,
  createDragonRocketModel,
} from './models.js';

export const MODE_CONFIG = {
  walk:    { label: 'TOUCHDOWN', maxSpeed: 12, sprintSpeed: 20, accel: 48, turnSpeed: 2.8, camDist: 9.5, camH: 4.5 },
  jetpack: { label: 'JETPACK BEAR', maxSpeed: 34, sprintSpeed: 58, accel: 65, turnSpeed: 2.6, camDist: 13.5, camH: 5.5 },
  bike:    { label: 'CORNELL BIKE', maxSpeed: 26, sprintSpeed: 36, accel: 35, turnSpeed: 2.4, camDist: 10.5, camH: 4.6 },
  car:     { label: 'BIG RED ROADSTER', maxSpeed: 48, sprintSpeed: 68, accel: 42, turnSpeed: 2.1, camDist: 13.5, camH: 5.4 },
  tcat:    { label: 'TCAT ROUTE 30', maxSpeed: 36, sprintSpeed: 48, accel: 26, turnSpeed: 1.65, camDist: 18.0, camH: 7.5 },
  dragon:  { label: 'DRAGON ROCKET', maxSpeed: 64, sprintSpeed: 96, accel: 75, turnSpeed: 2.6, camDist: 14.5, camH: 5.8 },
};

export const BEAR_OUTFITS = {
  hoodie: {
    id: 'hoodie',
    shortLabel: 'HOODIE',
    label: 'CLASSIC CORNELL HOODIE',
    sub: 'Carnelian Big Red fleece & white C emblem',
  },
  hockey: {
    id: 'hockey',
    shortLabel: 'HOCKEY',
    label: 'LYNAH BIG RED HOCKEY',
    sub: 'Carnelian game jersey & Cornell helmet',
  },
  winter: {
    id: 'winter',
    shortLabel: 'WINTER',
    label: 'ITHACA WINTER PUFFER',
    sub: 'Quilted puffer, striped pom beanie & knit scarf',
  },
  grad: {
    id: 'grad',
    shortLabel: 'GRAD',
    label: 'COMMENCEMENT CAP & GOWN',
    sub: 'Academic robe, Carnelian stole & mortarboard',
  },
};

const BEAR_OUTFIT_ORDER = ['hoodie', 'hockey', 'winter', 'grad'];
const BEAR_OUTFIT_STORAGE_KEY = 'cornell3d_bear_outfit_v1';

const MODE_SHORT_LABEL = {
  jetpack: 'JETPACK',
  bike: 'BIKE',
  car: 'ROADSTER',
  tcat: 'TCAT 30',
  dragon: 'DRAGON',
  walk: 'BEAR',
};

const SLOPE_HALF_SPAN = {
  walk: 0.65,
  jetpack: 0.65,
};

// Tire contact patches in metres from the vehicle origin (fallback for model.wheelbase in models.js)
const VEHICLE_WHEELBASE = {
  bike:   { halfTrack: 0.35, frontZ: 0.58, rearZ: 0.58 },
  car:    { halfTrack: 0.90, frontZ: 1.32, rearZ: 1.28 },
  tcat:   { halfTrack: 1.20, frontZ: 2.75, rearZ: 2.55 },
  dragon: { halfTrack: 0.42, frontZ: 0.92, rearZ: 0.86 },
};

const VEHICLE_PITCH_MAX = 0.46;
const VEHICLE_ROLL_MAX = 0.34;
const STEP_ABSORB_MAX = 0.65;
const STEP_OFFSET_MAX = 0.55;
const HOVER_CEILING_AGL = 138;
const IDLE_LOOK_DELAY = 1.6;
const BLINK_DURATION = 0.14;
const NOZZLE_GIMBAL_MAX = 0.16;

const FOV_BOOST_MAX = {
  walk: 3,
  bike: 6,
  tcat: 6,
  car: 9,
  jetpack: 10,
  dragon: 10,
};

const BASE_FOV = 58;
const PARTICLE_MAX = 160;
const CONTRAIL_MAX = 64;

const COYOTE_TIME = {
  walk: 0.15,
  bike: 0.12,
  dragon: 0.12,
};

const JUMP_BUFFER_TIME = {
  walk: 0.15,
  bike: 0.12,
  dragon: 0.12,
};

const JUMP_CUT_GRACE = 0.06;

// Reverse top speed as a fraction of maxSpeed (walk keeps its full backpedal)
const REVERSE_SPEED_SCALE = {
  walk: 1,
  bike: 0.35,
  car: 0.36,
  tcat: 0.28,
  dragon: 0.35,
};

const HANDBRAKE_CONFIG = {
  car:  { decel: 74, steerDecel: 46, maxSlip: 0.52, yawGain: 1.32 },
  tcat: { decel: 42, steerDecel: 36, maxSlip: 0.09, yawGain: 1.10 },
};

const REVERSE_LIGHT_ON = 3.4;
const TIRE_FX_INTERVAL = 0.032;
const TIRE_DUST_INTERVAL = 0.045;

// Particle & landing-ring tints per surface condition: [r0, g0, b0, r1, g1, b1]
const DUST_TINTS = {
  spring:    { rgb: [0.78, 0.72, 0.58, 0.85, 0.83, 0.74], ring: 0xe4dfcb },
  autumn:    { rgb: [0.83, 0.69, 0.50, 0.89, 0.81, 0.69], ring: 0xede0c8 },
  snow:      { rgb: [0.97, 0.99, 1.00, 0.88, 0.93, 0.99], ring: 0xf2f7ff },
  rain:      { rgb: [0.58, 0.68, 0.78, 0.44, 0.53, 0.63], ring: 0xb4c4d2 },
  rainMist:  { rgb: [0.72, 0.80, 0.88, 0.56, 0.65, 0.75], ring: 0xc8d8e6 },
  leafMaple: { rgb: [0.82, 0.16, 0.12, 0.68, 0.12, 0.10], ring: 0xd1291f },
  leafRust:  { rgb: [0.80, 0.34, 0.13, 0.64, 0.25, 0.10], ring: 0xcc5721 },
  leafGold:  { rgb: [0.89, 0.68, 0.18, 0.75, 0.54, 0.14], ring: 0xe3ad2e },
  smoke:     { rgb: [0.90, 0.90, 0.92, 0.70, 0.71, 0.74], ring: 0xe6e6ea },
  path:      { rgb: [0.84, 0.80, 0.72, 0.90, 0.87, 0.80], ring: 0xe6dfd1 },
  road:      { rgb: [0.64, 0.65, 0.67, 0.74, 0.75, 0.77], ring: 0xc2c4c8 },
  grass:     { rgb: [0.64, 0.62, 0.44, 0.72, 0.70, 0.54], ring: 0xc9c49e },
};

const LEAF_TINT_KEYS = ['leafMaple', 'leafRust', 'leafGold'];

const WHEEL_RADIUS = {
  bike: 0.36,
  car: 0.38,
  tcat: 0.52,
  dragon: 0.42,
};

const MAX_STEER_ANGLE = {
  bike: 0.42,
  car: 0.42,
  dragon: 0.42,
  tcat: 0.30,
};

const VEHICLE_SUSP_CONFIG = {
  bike:   { pitchK: 85, pitchD: 14.5, pitchGain: 0.0020, pitchMax: 0.075, rollK: 90, rollD: 15.0, rollGain: 0.0005, rollMax: 0.025, heaveK: 105, heaveD: 15.5, heaveMax: 0.09, stopNodPitch: 0.34, stopNodHeave: 0.12, crestHeave: 0.068, crestPitch: 0.16, camberRoll: 0.09, gradePitch: 0.075, gradeRoll: 0.030 },
  car:    { pitchK: 78, pitchD: 13.5, pitchGain: 0.0017, pitchMax: 0.065, rollK: 72, rollD: 12.8, rollGain: 0.0026, rollMax: 0.085, heaveK: 95,  heaveD: 14.5, heaveMax: 0.11, stopNodPitch: 0.58, stopNodHeave: 0.24, crestHeave: 0.075, crestPitch: 0.14, camberRoll: 0.16, gradePitch: 0.085, gradeRoll: 0.060 },
  tcat:   { pitchK: 34, pitchD: 8.2,  pitchGain: 0.0019, pitchMax: 0.055, rollK: 30, rollD: 7.6,  rollGain: 0.0032, rollMax: 0.075, heaveK: 42,  heaveD: 8.8,  heaveMax: 0.16, stopNodPitch: 0.52, stopNodHeave: 0.34, crestHeave: 0.105, crestPitch: 0.11, camberRoll: 0.22, gradePitch: 0.110, gradeRoll: 0.095 },
  dragon: { pitchK: 92, pitchD: 15.0, pitchGain: 0.0018, pitchMax: 0.085, rollK: 95, rollD: 15.5, rollGain: 0.0006, rollMax: 0.030, heaveK: 110, heaveD: 16.0, heaveMax: 0.10, stopNodPitch: 0.36, stopNodHeave: 0.14, crestHeave: 0.072, crestPitch: 0.17, camberRoll: 0.10, gradePitch: 0.080, gradeRoll: 0.035 },
};

const CAM_LEAD_CONFIG = {
  walk:    { time: 0.22, maxHoriz: 2.0, latGain: 0.45 },
  bike:    { time: 0.24, maxHoriz: 2.6, latGain: 0.65 },
  tcat:    { time: 0.24, maxHoriz: 2.8, latGain: 0.70 },
  car:     { time: 0.27, maxHoriz: 3.3, latGain: 0.85 },
  jetpack: { time: 0.30, maxHoriz: 3.8, latGain: 0.80 },
  dragon:  { time: 0.30, maxHoriz: 3.8, latGain: 0.90 },
};

const LANDING_RING_POOL = 3;

const CAMERA_MODES = ['follow', 'shoulder', 'firstPerson'];
const CAMERA_MODE_META = {
  follow:      { label: 'THIRD-PERSON FOLLOW', sub: 'Classic wide campus view' },
  shoulder:    { label: 'OVER-THE-SHOULDER',   sub: 'Close cinematic framing' },
  firstPerson: { label: 'FIRST-PERSON VIEW',   sub: 'Pedestrian eye-level · drag to look' },
};
const FIRST_PERSON_EYE_Y = {
  walk: 1.82,
  jetpack: 1.82,
  bike: 1.52,
  car: 1.38,
  tcat: 2.45,
  dragon: 1.32,
};

function clamp(v, lo, hi) {
  return v < lo ? lo : (v > hi ? hi : v);
}

function smoothstep(edge0, edge1, x) {
  const u = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return u * u * (3 - 2 * u);
}

// Hip angle that shortens the bear's 0.34 m thigh + 0.46 m shank by `lift` with the ankle under the hip
function stepHipAngle(lift) {
  return lift > 0 ? Math.sqrt(lift * 3.38) * (lift / (lift + 0.006)) : 0;
}

export class PlayerController {
  constructor(scene, camera, terrain, audio) {
    this.scene = scene;
    this.camera = camera;
    this.terrain = terrain;
    this.audio = audio;

    this.mode = 'walk';
    this.pos = new THREE.Vector3(4, terrain.getHeight(4, -68), -68);
    this.vel = new THREE.Vector3();
    this.yaw = 2.81; // Facing McGraw Tower across the southern Arts Quad lawn
    this.speed = 0;
    this.vy = 0;
    this.grounded = true;
    this.altitude = 0;

    // Camera orbit & dynamic feel state (pre-allocated for zero-GC updates)
    this.cameraMode = 'follow';
    this.camYaw = this.yaw;
    this.camPitch = 0.12;
    this.camZoom = 1.0;
    this._targetCamZoom = 1.0;
    this._camYawVel = 0;
    this._camPitchVel = 0;
    this._orbitHoldTimer = 0;
    this._autoFollowRamp = 1;
    this._idleOrbitTimer = 0;
    this._idleAutoCenterRamp = 0;
    this.dragging = false;
    this.lastMouse = { x: 0, y: 0 };
    this._desiredCam = new THREE.Vector3();
    this._lookTarget = new THREE.Vector3();
    this._smoothLookAt = new THREE.Vector3(this.pos.x, this.pos.y + 2.2, this.pos.z);
    this._camUp = new THREE.Vector3(0, 1, 0);
    this._camDip = 0;
    this._camDipVel = 0;
    this._camRoll = 0;
    this._camTerrainLift = 0;
    this._camBoomPull = 0;
    this._camCollHoldTimer = 0;
    this._camCollReleaseT = 0;
    this._camPosVel = new THREE.Vector3();
    this._lookPosVel = new THREE.Vector3();
    this._camVelLead = new THREE.Vector3();
    this._fovVel = 0;
    this._camAccelLag = 0;
    this._camLatShift = 0;
    this._headBobY = 0;
    this._headBobSway = 0;
    this._fpStrideRoll = 0;
    this._fpStridePitch = 0;
    this._otsStrideRoll = 0;
    this._sprintSwayBlend = 0;
    this._strideBobY = 0;
    this._strideBobX = 0;
    this._strideBobBlend = 0;
    this._reverseCamPull = 0;
    this._camDistCur = MODE_CONFIG.walk.camDist;
    this._camHCur = MODE_CONFIG.walk.camH;
    this._camEyeYCur = FIRST_PERSON_EYE_Y.walk;
    this._modeCamTimer = 0;
    this._camModeBlend = 1;
    this._camModeDur = 0.34;
    this._camModeFromPos = new THREE.Vector3();
    this._camModeFromLook = new THREE.Vector3();
    this._camPitchBlendTarget = null;

    // Interactive mascot emote & jetpack air-brake state
    this._emote = { active: null, lastName: null, elapsed: 0, duration: 0, blend: 0 };
    this._airBrakeCooldown = 0;

    // Zero-GC flight & vehicle telemetry snapshot state
    this._isBoosting = false;
    this._isAirBraking = false;
    this._isBraking = false;
    this._telemetrySnap = {
      active: false,
      mode: 'walk',
      modeLabel: 'BEAR',
      mph: 0,
      speedNorm: 0,
      altitude: 0,
      vy: 0,
      gradePct: 0,
      boost: false,
      airBrake: false,
      braking: false,
      grounded: true,
      gear: 'N',
      flightState: 'HOVER',
    };

    // Coyote time, jump buffering, sprint ignition & slope posture state
    this._coyoteTimer = 0;
    this._jumpBufferTimer = 0;
    this._sinceJump = 0;
    this._prevJumpUp = false;
    this._wasSprinting = false;
    this._sprintBurstCooldown = 0;
    this._sprintLean = 0;
    this._slopePosture = 0;
    this._climb = 0;
    this._descend = 0;
    this._breath = 0;
    this._skidCooldown = 0;
    this._tireSmokeCooldown = 0;
    this._tireSprayCooldown = 0;
    this._tireDustCooldown = 0;
    this._reverseGlow = 0;
    this._brakeGlow = 0;

    // Slope, banking, suspension & squash-and-stretch state
    this._pitch = 0;
    this._roll = 0;
    this._slope = { pitch: 0, roll: 0, fwdGrade: 0, latGrade: 0 };
    this._avgWheelY = this.pos.y;
    this._wheelPlaneOffset = 0;

    // Visual step damping & per-foot stair IK state
    this._prevGroundY = this.pos.y;
    this._stepSmoothY = 0;
    this._fwdGrade = 0;
    this._footLiftL = 0;
    this._footLiftR = 0;
    this._pelvisDrop = 0;

    // Jetpack altitude-hold & hover telemetry state (zero-GC)
    this._hoverHoldY = 0;
    this._hoverLocked = false;
    this._hoverLockBlend = 0;
    this._hoverAltSeeded = false;
    this._hoverHoldErr = 0;
    this._jpBoostGlow = 0;
    this._jpHoverLedBlend = 0;
    this._jpLedIdleColor = new THREE.Color(0xff2222);
    this._jpLedHoverColor = new THREE.Color(0x28f0b8);
    this._jpLedBoostColor = new THREE.Color(0xff9c24);
    this._jpLedScratch = new THREE.Color();
    this._jpThroatIdleColor = new THREE.Color(0xff8c3a);
    this._jpThroatIdleEmissive = new THREE.Color(0xff6a1a);
    this._jpThroatBoostColor = new THREE.Color(0xffd268);
    this._jpThroatBoostEmissive = new THREE.Color(0xffa424);
    this._jpThroatScratch = new THREE.Color();
    this._tlRunColor = new THREE.Color(0xc81014);
    this._tlBrakeColor = new THREE.Color(0xff2c1a);
    this._hlBaseColor = new THREE.Color();
    this._hlBoostColor = new THREE.Color(0xfff6e0);

    // Idle look-around, blink & weight-shift state
    this._idleTimer = 0;
    this._idleSeed = 0x2f6e2b1;
    this._idleBlend = 0;
    this._idleGlance = { yaw: 0, pitch: 0, tilt: 0, shift: 0, curious: 0, easeYaw: 0, easePitch: 0, easeTilt: 0 };
    this._idleRamp = 0;
    this._idleLookYaw = 0;
    this._idleLookPitch = 0;
    this._idleLookTilt = 0;
    this._idleLookHold = 0;
    this._idleShift = 0;
    this._idleCurious = 0;
    this._blinkTimer = 3.2;
    this._blinkPhase = 0;
    this._earTwitchTimer = 2.4;
    this._earTwitchSide = 1;
    this._earTwitchEnv = 0;
    this._earTwitchElapsed = -1;
    this._earTwitchDoubleGap = 0;
    this._sighTimer = 9.5;
    this._sighPhase = 0;
    this._sighEnv = 0;
    this._prevSlopePitch = 0;
    this._prevSlopeRoll = 0;
    this._prevSpeed = 0;
    this._yawVel = 0;
    this._accelRate = 0;
    this._squashY = 1;
    this._squashVel = 0;
    this._landFlex = 0;
    this._landFlexVel = 0;
    this._landFollow = 0;
    this._landFollowVel = 0;
    this._landImpact = 0;
    this._landLeadSide = 1;
    this._landSlopePitch = 0;
    this._landSlopeRoll = 0;
    this._pivotTimer = 0;
    this._pivotDir = 0;
    this._pivotEnv = 0;
    this._pivotCooldown = 0;
    this._prevTurn = 0;
    this._torsoYaw = 0;
    this._suspPitch = 0;
    this._suspPitchVel = 0;
    this._suspRoll = 0;
    this._suspRollVel = 0;
    this._suspHeave = 0;
    this._suspHeaveVel = 0;
    this._driftSlip = 0;
    this._headYaw = 0;
    this._headPitch = 0;
    this._earBounce = 0;
    this._earSwayZ = 0;
    this._earSwayVel = 0;
    this._scarfLagX = 0;
    this._scarfLagZ = 0;
    this._tasselVelZ = 0;
    this._tasselVelX = 0;
    this._beaniePom = null;
    this._beaniePomBaseY = 0.715;
    this._jumpCarrySpeed = 0;
    this._landCarryTimer = 0;
    this._flameThrust = 0;
    this._exhaustToggle = 0;
    this._exhaustAccum = 0;
    this._contrailAccum = 0;
    this._jetpackDive = 0;
    this._jetpackAirspeedNorm = 0;
    this._dustCooldown = 0;
    this._carExhaustCooldown = 0;
    this._tcatExhaustCooldown = 0;
    this._coldVaporCooldown = 0;
    this._steerAngle = 0;
    this._bikeCounterLean = 0;
    this._bikeLeanVel = 0;
    this._prevBikeTurn = 0;
    this._todBeamOpacity = 0.13;
    this._todCabinOpacity = 0.16;
    this._todGlowScale = 1.0;
    this._highBeamFlare = 0;

    // Weather-reactive Touchdown Bear fur/garment sheen & winter snow-frost state (zero-GC)
    this._bearWetness = 0;
    this._bearFrost = 0;
    this._bearFurBaseColor = new THREE.Color(0x6e4322);
    this._bearFurDarkColor = new THREE.Color(0x281408);
    this._bearTanBaseColor = new THREE.Color(0xc59a6b);
    this._bearTanDarkColor = new THREE.Color(0x5a3e22);
    this._bearGarmentBaseColor = new THREE.Color(0xb31b1b);
    this._bearGarmentDarkColor = new THREE.Color(0x550a0a);
    this._bearFurBaseRoughness = 0.86;
    this._bearFurBaseMetalness = 0.02;
    this._bearTanBaseRoughness = 0.83;
    this._bearTanBaseMetalness = 0.02;
    this._bearGarmentBaseRoughness = 0.78;

    // Sprint-to-idle deceleration foot-plant, turn-in, vehicle stop-nod & jetpack pitch/camera state (zero-GC)
    this._stopPlant = 0;
    this._stopPlantTimer = 0;
    this._stopPlantSide = 1;
    this._stopPlantCooldown = 0;
    this._stopPlantScuffDone = false;
    this._snapTurnTimer = 0;
    this._snapTurnDir = 0;
    this._snapTurnEnv = 0;
    this._sprintCornerLean = 0;
    this._stopNodCooldown = 0;
    this._wasVehicleDecel = false;
    this._jetpackForwardBlend = 0;
    this._jetpackPitchVel = 0;
    this._jetpackRollVel = 0;
    this._jetpackCamPitch = 0;
    this._jpShakeBlend = 0;

    // Zero-GC scratch objects for tilted exhaust & contrail orientation
    this._exEuler = new THREE.Euler(0, 0, 0, 'YXZ');
    this._exLocal = new THREE.Vector3();
    this._exDir = new THREE.Vector3();
    this._cQuat = new THREE.Quaternion();
    this._cAxisZ = new THREE.Vector3(0, 0, 1);
    this._ringUp = new THREE.Vector3(0, 1, 0);
    this._ringNormal = new THREE.Vector3(0, 1, 0);

    // Input state
    this.keys = {};
    this._bindInput();

    // Build all 3D models
    this.root = new THREE.Group();
    this.root.rotation.order = 'YXZ';
    this.root.position.copy(this.pos);
    scene.add(this.root);

    this.models = {
      bear: createTouchdownBear(),
      bike: createBikeModel(),
      car: createCarModel(),
      tcat: createTcatBusModel(),
      dragon: createDragonRocketModel(),
    };

    for (const m of Object.values(this.models)) {
      m.group.visible = false;
      this.root.add(m.group);
    }
    this.models.bear.group.visible = true;
    this._browBaseY = this.models.bear.brows?.length ? this.models.bear.brows[0].position.y : 0;
    this._shoulderBaseY = this.models.bear.leftArm ? this.models.bear.leftArm.position.y : 0;

    // Enhance Touchdown Bear with ear references, Cornell knit scarf & 4-outfit wardrobe
    this._bearEars = [];
    this._scarfGroup = null;
    this._scarfTail = null;
    this._scarfTailTip = null;
    this._enhanceTouchdownBear();
    this.outfit = 'hoodie';
    this._outfitRig = null;
    this._gradTasselPivot = null;
    this._initTouchdownOutfits();
    const bearMats = this.models.bear.materials;
    if (bearMats?.fur) {
      this._bearFurBaseColor.copy(bearMats.fur.color);
      this._bearFurDarkColor.copy(bearMats.fur.color).multiplyScalar(0.35);
      this._bearFurBaseRoughness = bearMats.fur.roughness;
      this._bearFurBaseMetalness = bearMats.fur.metalness;
    }
    if (bearMats?.tanFur) {
      this._bearTanBaseColor.copy(bearMats.tanFur.color);
      this._bearTanDarkColor.copy(bearMats.tanFur.color).multiplyScalar(0.42);
      this._bearTanBaseRoughness = bearMats.tanFur.roughness;
      this._bearTanBaseMetalness = bearMats.tanFur.metalness;
    }

    // Upgrade all 4 vehicles with front-wheel steering pivots & Cornell trim
    this._vehicleRig = {
      steerPivots: { bike: [], car: [], tcat: [], dragon: [] },
      dragonUnderglow: null,
    };
    this._enhanceVehicles();

    // Time-of-day emissive headlight cones, reactive taillights & TCAT cabin glow (0 PointLights)
    this._vehicleLights = null;
    this._initVehicleLighting();

    // Cache default taillight emissiveIntensity for car, TCAT & dragon
    this._cacheTaillightDefaults(this.models.car);
    this._cacheTaillightDefaults(this.models.tcat);
    this._cacheTaillightDefaults(this.models.dragon);

    // Optional carried pumpkin mount (for 1997 McGraw Tower Pumpkin Heist)
    this.carriedMount = new THREE.Group();
    this.carriedMount.position.set(0, 2.7, 0);
    this.root.add(this.carriedMount);

    // Single-draw-call instanced particle system (replaces 28-mesh smokePool)
    this._pDummy = new THREE.Object3D();
    this._pColor = new THREE.Color();
    this._pSpawnPos = new THREE.Vector3();
    this._initParticles();
    this._initContrails();
    this._initLandingRings();

    this.animTime = 0;
    this.setMode('walk');
    this._snapCamera();
  }

  _enhanceTouchdownBear() {
    const bear = this.models.bear;
    if (!bear || !bear.head || !bear.group) return;

    // Collect left & right ear pivot groups (or fallback to legacy meshes at y > 0.45)
    if (bear.leftEar && bear.rightEar) {
      this._bearEars.push(
        {
          mesh: bear.leftEar,
          baseY: bear.leftEar.position.y,
          baseZ: bear.leftEar.position.z,
          baseScaleY: bear.leftEar.scale.y,
          side: -1,
          isPivot: true,
        },
        {
          mesh: bear.rightEar,
          baseY: bear.rightEar.position.y,
          baseZ: bear.rightEar.position.z,
          baseScaleY: bear.rightEar.scale.y,
          side: 1,
          isPivot: true,
        }
      );
    } else {
      for (const child of bear.head.children) {
        if (child.position.y > 0.45) {
          this._bearEars.push({
            mesh: child,
            baseY: child.position.y,
            baseZ: child.position.z,
            baseScaleY: child.scale.y,
            side: child.position.x < 0 ? -1 : 1,
            isPivot: false,
          });
        }
      }
    }

    // Lightweight Cornell Carnelian-and-White striped knit scarf (zero shadow cost)
    const redKnitMat = new THREE.MeshStandardMaterial({
      color: 0xb31b1b,
      roughness: 0.92,
      metalness: 0.02,
    });
    const whiteKnitMat = new THREE.MeshStandardMaterial({
      color: 0xf7f7f5,
      roughness: 0.9,
      metalness: 0.02,
    });

    const scarfGroup = new THREE.Group();
    scarfGroup.name = 'TouchdownScarf';
    scarfGroup.position.set(0, 1.46, 0);

    const collar = new THREE.Mesh(
      new THREE.TorusGeometry(0.195, 0.042, 8, 18),
      redKnitMat
    );
    collar.rotation.x = Math.PI / 2 + 0.14;
    collar.position.set(0, 0.01, -0.01);
    collar.castShadow = false;
    collar.receiveShadow = false;
    scarfGroup.add(collar);

    // Crisp white knit accent bands on the collar
    for (const angle of [-0.55, 0.55]) {
      const band = new THREE.Mesh(
        new THREE.BoxGeometry(0.055, 0.075, 0.06),
        whiteKnitMat
      );
      band.position.set(Math.sin(angle) * 0.19, 0.0, -Math.cos(angle) * 0.19);
      band.rotation.y = -angle;
      band.castShadow = false;
      band.receiveShadow = false;
      scarfGroup.add(band);
    }

    // Fluttering rear scarf tail hanging over the back shoulder (+Z is rear)
    const scarfTail = new THREE.Group();
    scarfTail.position.set(0.085, -0.01, 0.17);

    const segGeo = new THREE.BoxGeometry(0.088, 0.125, 0.026);
    const seg1 = new THREE.Mesh(segGeo, redKnitMat);
    seg1.position.set(0, -0.065, 0);
    seg1.castShadow = false;
    seg1.receiveShadow = false;
    scarfTail.add(seg1);

    const seg2 = new THREE.Mesh(segGeo, whiteKnitMat);
    seg2.position.set(0, -0.185, 0.004);
    seg2.castShadow = false;
    seg2.receiveShadow = false;
    scarfTail.add(seg2);

    // Articulated lower tail tip for smooth wind ripple
    const scarfTailTip = new THREE.Group();
    scarfTailTip.position.set(0, -0.245, 0.006);

    const seg3 = new THREE.Mesh(segGeo, redKnitMat);
    seg3.position.set(0, -0.065, 0);
    seg3.castShadow = false;
    seg3.receiveShadow = false;
    scarfTailTip.add(seg3);

    const fringe = new THREE.Mesh(
      new THREE.BoxGeometry(0.086, 0.045, 0.022),
      whiteKnitMat
    );
    fringe.position.set(0, -0.145, 0);
    fringe.castShadow = false;
    fringe.receiveShadow = false;
    scarfTailTip.add(fringe);

    scarfTail.add(scarfTailTip);
    scarfGroup.add(scarfTail);
    bear.group.add(scarfGroup);

    this._scarfGroup = scarfGroup;
    this._scarfTail = scarfTail;
    this._scarfTailTip = scarfTailTip;
  }

  _initTouchdownOutfits() {
    const bear = this.models.bear;
    if (!bear || !bear.group || !bear.head || !bear.leftArm || !bear.rightArm) return;

    // Locate the torso child Group near y = 1.13 that is not head/arms/legs/jetpack/scarf
    const known = new Set([
      bear.head,
      bear.leftArm,
      bear.rightArm,
      bear.leftLeg,
      bear.rightLeg,
      bear.jetpackGroup,
      this._scarfGroup,
    ]);
    let torso = bear.torso || null;
    if (!torso) {
      for (const child of bear.group.children) {
        if (child.isGroup && !known.has(child) && Math.abs(child.position.y - 1.13) < 0.25) {
          torso = child;
          break;
        }
      }
    }
    if (!torso) return;

    // Identify shared redHoodieMat & redRibMat from torso meshes before cloning
    let origPrimaryMat = null;
    let origTrimMat = null;
    for (const child of torso.children) {
      if (!child.isMesh || !child.material || !child.material.color) continue;
      const hex = child.material.color.getHex();
      if (!origPrimaryMat && hex === 0xb31b1b) origPrimaryMat = child.material;
      if (!origTrimMat && hex === 0x861111) origTrimMat = child.material;
    }

    const garmentPrimaryMat = origPrimaryMat
      ? origPrimaryMat.clone()
      : new THREE.MeshStandardMaterial({ color: 0xb31b1b, roughness: 0.78, metalness: 0.05 });
    const garmentTrimMat = origTrimMat
      ? origTrimMat.clone()
      : new THREE.MeshStandardMaterial({ color: 0x861111, roughness: 0.85, metalness: 0.05 });

    // Clone garment materials on torso, leftArm & rightArm only (leaves sneakers & jetpack untouched)
    const hoodieOnlyMeshes = [];
    const emblemMeshes = [];
    const rebindGarment = (root) => {
      root.traverse((child) => {
        if (!child.isMesh) return;
        if (origPrimaryMat && child.material === origPrimaryMat) {
          child.material = garmentPrimaryMat;
        } else if (origTrimMat && child.material === origTrimMat) {
          child.material = garmentTrimMat;
        }
      });
    };
    rebindGarment(torso);
    rebindGarment(bear.leftArm);
    rebindGarment(bear.rightArm);

    for (const child of torso.children) {
      if (!child.isMesh || child.userData?.isSnowFrost) continue;
      const p = child.position;
      if (child.geometry && child.geometry.type === 'PlaneGeometry') {
        emblemMeshes.push(child);
      } else if (
        // Front kangaroo pocket
        (p.z < -0.18 && p.y < 0) ||
        // Front hoodie drawstrings & aglets
        (p.z < -0.22 && p.y > 0.03 && Math.abs(p.x) > 0.03) ||
        // Rear hood collar, pouch & lining
        (p.y >= 0.29 && p.z >= 0.02)
      ) {
        hoodieOnlyMeshes.push(child);
      }
    }

    // Shared outfit materials (0 lights, zero shadows on decorative attachments)
    const carnelianMat = new THREE.MeshStandardMaterial({ color: 0xb31b1b, roughness: 0.68, metalness: 0.06 });
    const carnelianGlossMat = new THREE.MeshStandardMaterial({ color: 0xb31b1b, roughness: 0.28, metalness: 0.18 });
    const carnelianSatinMat = new THREE.MeshStandardMaterial({ color: 0xc21e1e, roughness: 0.38, metalness: 0.14 });
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf7f7f5, roughness: 0.72, metalness: 0.04 });
    const blackMat = new THREE.MeshStandardMaterial({ color: 0x121216, roughness: 0.82, metalness: 0.06 });
    const gownBlackMat = new THREE.MeshStandardMaterial({ color: 0x121216, roughness: 0.90, metalness: 0.03 });
    const pufferMat = new THREE.MeshStandardMaterial({ color: 0x1a1d24, roughness: 0.58, metalness: 0.08 });
    const pufferDarkMat = new THREE.MeshStandardMaterial({ color: 0x12151b, roughness: 0.66, metalness: 0.08 });
    const visorMat = new THREE.MeshStandardMaterial({
      color: 0x151820,
      roughness: 0.12,
      metalness: 0.65,
      transparent: true,
      opacity: 0.82,
    });
    const silverMat = new THREE.MeshStandardMaterial({ color: 0xd8dee6, roughness: 0.24, metalness: 0.85 });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xe8c252, roughness: 0.36, metalness: 0.58 });

    const makeGroup = (parent, name) => {
      const g = new THREE.Group();
      g.name = name;
      g.visible = false;
      parent.add(g);
      return g;
    };

    const addPart = (parent, geo, mat, x, y, z, rx = 0, ry = 0, rz = 0, sx = 1, sy = 1, sz = 1) => {
      const m = this._addNoShadowMesh(parent, geo, mat, x, y, z, rx, ry, rz);
      if (sx !== 1 || sy !== 1 || sz !== 1) m.scale.set(sx, sy, sz);
      return m;
    };

    // --- 1. HOCKEY OUTFIT: Lynah Big Red Hockey Jersey + Helmet ---
    const leftForearmParent = bear.leftElbow || bear.leftArm;
    const rightForearmParent = bear.rightElbow || bear.rightArm;
    const forearmYOffset = bear.leftElbow ? 0.22 : 0;

    const hockeyTorso = makeGroup(torso, 'OutfitHockeyTorso');
    const hockeyArmL = makeGroup(leftForearmParent, 'OutfitHockeyArmL');
    const hockeyArmR = makeGroup(rightForearmParent, 'OutfitHockeyArmR');
    const hockeyHead = makeGroup(bear.head, 'OutfitHockeyHead');

    // Bold Carnelian / White / Black horizontal lower jersey stripes
    addPart(hockeyTorso, new THREE.CylinderGeometry(0.273, 0.275, 0.048, 18, 1, true), whiteMat, 0, -0.10, 0, 0, 0, 0, 1.125, 1, 0.865);
    addPart(hockeyTorso, new THREE.CylinderGeometry(0.274, 0.276, 0.044, 18, 1, true), blackMat, 0, -0.15, 0, 0, 0, 0, 1.125, 1, 0.865);
    addPart(hockeyTorso, new THREE.CylinderGeometry(0.272, 0.268, 0.042, 18, 1, true), whiteMat, 0, -0.20, 0, 0, 0, 0, 1.12, 1, 0.86);

    // Shoulder yokes (white with crisp black lower trim)
    addPart(hockeyTorso, new THREE.SphereGeometry(0.286, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.48), whiteMat, 0, 0.275, 0, 0, 0, 0, 1.155, 0.52, 0.845);
    addPart(hockeyTorso, new THREE.TorusGeometry(0.262, 0.014, 8, 20), blackMat, 0, 0.255, 0, Math.PI / 2, 0, 0, 1.12, 0.84, 1);

    // V-neck lace-up collar
    addPart(hockeyTorso, new THREE.TorusGeometry(0.155, 0.028, 8, 18), whiteMat, 0, 0.345, -0.01, Math.PI / 2 + 0.16, 0, 0);
    for (const s of [-1, 1]) {
      addPart(hockeyTorso, new THREE.BoxGeometry(0.028, 0.12, 0.024), whiteMat, s * 0.042, 0.275, -0.228, 0.14, 0, s * 0.34);
    }
    addPart(hockeyTorso, new THREE.BoxGeometry(0.052, 0.085, 0.016), blackMat, 0, 0.265, -0.222, 0.12, 0, 0);
    for (const ly of [0.292, 0.268, 0.244]) {
      addPart(hockeyTorso, new THREE.BoxGeometry(0.054, 0.011, 0.018), whiteMat, 0, ly, -0.232);
    }

    // Sleeve white/black/white horizontal bands
    for (const armGrp of [hockeyArmL, hockeyArmR]) {
      addPart(armGrp, new THREE.CylinderGeometry(0.086, 0.083, 0.042, 12), whiteMat, 0, -0.24 + forearmYOffset, 0);
      addPart(armGrp, new THREE.CylinderGeometry(0.083, 0.080, 0.036, 12), blackMat, 0, -0.285 + forearmYOffset, 0);
      addPart(armGrp, new THREE.CylinderGeometry(0.080, 0.077, 0.038, 12), whiteMat, 0, -0.33 + forearmYOffset, 0);
    }

    // Carnelian Cornell hockey helmet with dark visor on bear.head
    addPart(hockeyHead, new THREE.SphereGeometry(0.288, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.62), carnelianGlossMat, 0, 0.305, 0.01, -0.06, 0, 0, 1.07, 1.02, 1.02);
    addPart(hockeyHead, new THREE.BoxGeometry(0.045, 0.025, 0.38), whiteMat, 0, 0.575, 0.01, -0.04, 0, 0);
    // Helmet side ear-guard shells & chin strap
    for (const s of [-1, 1]) {
      addPart(hockeyHead, new THREE.BoxGeometry(0.038, 0.16, 0.15), carnelianGlossMat, s * 0.295, 0.31, 0.02);
      addPart(hockeyHead, new THREE.BoxGeometry(0.016, 0.16, 0.024), blackMat, s * 0.255, 0.18, -0.08, 0.2, 0, s * 0.24);
    }
    addPart(hockeyHead, new THREE.BoxGeometry(0.16, 0.022, 0.028), blackMat, 0, 0.105, -0.155);
    // Curved dark tinted hockey visor across eyes
    addPart(hockeyHead, new THREE.CylinderGeometry(0.275, 0.275, 0.11, 16, 1, true, Math.PI * 0.72, Math.PI * 0.56), visorMat, 0, 0.35, -0.02, 0.06, 0, 0);
    addPart(hockeyHead, new THREE.TorusGeometry(0.278, 0.010, 6, 16, Math.PI * 0.62), blackMat, 0, 0.405, -0.02, Math.PI / 2 + 0.06, 0, Math.PI * 0.19);

    // --- 2. WINTER OUTFIT: Ithaca Winter Puffer + Knit Pom-Pom Beanie (+ existing animated scarf) ---
    const winterTorso = makeGroup(torso, 'OutfitWinterTorso');
    const winterArmL = makeGroup(bear.leftArm, 'OutfitWinterArmL');
    const winterArmR = makeGroup(bear.rightArm, 'OutfitWinterArmR');
    const winterElbowL = makeGroup(leftForearmParent, 'OutfitWinterElbowL');
    const winterElbowR = makeGroup(rightForearmParent, 'OutfitWinterElbowR');
    const winterHead = makeGroup(bear.head, 'OutfitWinterHead');

    // Quilted horizontal puffer baffle rings on torso
    for (const [by, rad] of [[-0.18, 0.252], [-0.07, 0.262], [0.04, 0.264], [0.15, 0.258]]) {
      addPart(winterTorso, new THREE.TorusGeometry(rad, 0.046, 10, 20), pufferMat, 0, by, 0, Math.PI / 2, 0, 0, 1.12, 0.86, 1);
    }
    // Carnelian-lined stand collar
    addPart(winterTorso, new THREE.CylinderGeometry(0.19, 0.21, 0.11, 16), pufferDarkMat, 0, 0.32, 0);
    addPart(winterTorso, new THREE.TorusGeometry(0.175, 0.024, 8, 18), carnelianMat, 0, 0.365, 0, Math.PI / 2, 0, 0);
    // Front zipper placket & silver zipper pull
    addPart(winterTorso, new THREE.BoxGeometry(0.056, 0.56, 0.032), pufferDarkMat, 0, 0.03, -0.246);
    addPart(winterTorso, new THREE.BoxGeometry(0.012, 0.54, 0.014), silverMat, 0, 0.03, -0.262);
    addPart(winterTorso, new THREE.BoxGeometry(0.024, 0.038, 0.016), silverMat, 0, 0.24, -0.270);

    // Quilted puffer baffle rings on both sleeves (upper ring on arm, lower rings on articulated forearm)
    for (const armGrp of [winterArmL, winterArmR]) {
      addPart(armGrp, new THREE.TorusGeometry(0.088, 0.028, 8, 14), pufferMat, 0, -0.11, 0, Math.PI / 2, 0, 0);
    }
    for (const elbowGrp of [winterElbowL, winterElbowR]) {
      for (const [sy, srad] of [[-0.23, 0.084], [-0.35, 0.078]]) {
        addPart(elbowGrp, new THREE.TorusGeometry(srad, 0.028, 8, 14), pufferMat, 0, sy + forearmYOffset, 0, Math.PI / 2, 0, 0);
      }
    }

    // Carnelian-and-white striped knit pom-pom beanie sitting cleanly between the animated ears
    addPart(winterHead, new THREE.CylinderGeometry(0.185, 0.205, 0.075, 16), whiteMat, 0, 0.505, 0.0, 0, 0, 0, 1.0, 1, 0.96);
    addPart(winterHead, new THREE.CylinderGeometry(0.165, 0.185, 0.068, 16), carnelianMat, 0, 0.565, 0.0, 0, 0, 0, 1.0, 1, 0.96);
    addPart(winterHead, new THREE.SphereGeometry(0.165, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.55), whiteMat, 0, 0.585, 0.0, 0, 0, 0, 1.0, 0.72, 0.96);
    this._beaniePom = addPart(winterHead, new THREE.SphereGeometry(0.068, 12, 10), whiteMat, 0, 0.715, 0.0);
    this._beaniePomBaseY = 0.715;

    // --- 3. GRAD OUTFIT: Commencement Cap & Gown + Animated Tassel ---
    const gradTorso = makeGroup(torso, 'OutfitGradTorso');
    const gradArmL = makeGroup(leftForearmParent, 'OutfitGradArmL');
    const gradArmR = makeGroup(rightForearmParent, 'OutfitGradArmR');
    const gradHead = makeGroup(bear.head, 'OutfitGradHead');

    // Flared lower robe skirt on torso
    addPart(gradTorso, new THREE.CylinderGeometry(0.272, 0.355, 0.44, 18), gownBlackMat, 0, -0.36, 0, 0, 0, 0, 1.13, 1, 0.87);
    // Front gown center pleat & collar yoke
    addPart(gradTorso, new THREE.BoxGeometry(0.036, 0.78, 0.024), blackMat, 0, -0.05, -0.246);
    addPart(gradTorso, new THREE.TorusGeometry(0.18, 0.034, 8, 18), gownBlackMat, 0, 0.33, 0, Math.PI / 2 + 0.12, 0, 0);

    // Carnelian satin Commencement stole + white & gold honor cords
    addPart(gradTorso, new THREE.TorusGeometry(0.185, 0.028, 8, 18, Math.PI * 1.25), carnelianSatinMat, 0, 0.34, 0.01, Math.PI / 2 + 0.12, 0, -Math.PI * 0.125);
    for (const s of [-1, 1]) {
      addPart(gradTorso, new THREE.BoxGeometry(0.088, 0.56, 0.022), carnelianSatinMat, s * 0.115, 0.02, -0.242, 0.04, 0, s * 0.04);
      addPart(gradTorso, new THREE.BoxGeometry(0.088, 0.024, 0.024), whiteMat, s * 0.125, -0.245, -0.252, 0.04, 0, s * 0.04);
      // Gold & white honor cord strands
      addPart(gradTorso, new THREE.CylinderGeometry(0.009, 0.009, 0.48, 8), goldMat, s * 0.062, 0.06, -0.252, 0.04, 0, s * 0.03);
      addPart(gradTorso, new THREE.CylinderGeometry(0.007, 0.007, 0.44, 8), whiteMat, s * 0.045, 0.08, -0.250, 0.04, 0, s * 0.02);
    }

    // Wide bell sleeve cuffs on both forearms
    for (const armGrp of [gradArmL, gradArmR]) {
      addPart(armGrp, new THREE.CylinderGeometry(0.095, 0.145, 0.24, 14), gownBlackMat, 0, -0.35 + forearmYOffset, 0);
    }

    // Black square mortarboard cap on bear.head with animated Carnelian-and-gold tassel
    addPart(gradHead, new THREE.CylinderGeometry(0.185, 0.205, 0.10, 16), gownBlackMat, 0, 0.515, 0, 0, 0, 0, 1.04, 1, 0.98);
    const mortarBoard = addPart(gradHead, new THREE.BoxGeometry(0.50, 0.022, 0.50), gownBlackMat, 0, 0.575, 0.01, -0.05, Math.PI / 4, 0);
    addPart(gradHead, new THREE.CylinderGeometry(0.022, 0.022, 0.024, 10), goldMat, 0, 0.592, 0.01);

    // Cord running from center button to right-front corner of mortarboard
    addPart(gradHead, new THREE.BoxGeometry(0.24, 0.010, 0.010), carnelianSatinMat, 0.12, 0.588, -0.05, 0, 0.44, 0);
    const tasselPivot = new THREE.Group();
    tasselPivot.name = 'GradTasselPivot';
    tasselPivot.position.set(0.22, 0.572, -0.10);
    addPart(tasselPivot, new THREE.CylinderGeometry(0.008, 0.008, 0.13, 8), carnelianSatinMat, 0, -0.065, 0);
    addPart(tasselPivot, new THREE.CylinderGeometry(0.018, 0.014, 0.026, 8), goldMat, 0, -0.135, 0);
    addPart(tasselPivot, new THREE.ConeGeometry(0.024, 0.075, 10), carnelianSatinMat, 0, -0.18, 0);
    gradHead.add(tasselPivot);
    this._gradTasselPivot = tasselPivot;
    void mortarBoard;

    this._outfitRig = {
      garmentPrimaryMat,
      garmentTrimMat,
      hoodieOnlyMeshes,
      emblemMeshes,
      groups: {
        hockey: [hockeyTorso, hockeyArmL, hockeyArmR, hockeyHead],
        winter: [winterTorso, winterArmL, winterArmR, winterElbowL, winterElbowR, winterHead],
        grad: [gradTorso, gradArmL, gradArmR, gradHead],
      },
    };

    let savedOutfit = 'hoodie';
    try {
      const raw = window.localStorage.getItem(BEAR_OUTFIT_STORAGE_KEY);
      if (raw && BEAR_OUTFITS[raw]) savedOutfit = raw;
    } catch {
      // Ignore storage errors
    }
    this.setOutfit(savedOutfit, { persist: false, fx: false });
  }

  setOutfit(id, { persist = true, fx = true } = {}) {
    if (!BEAR_OUTFITS[id]) return null;
    const prev = this.outfit;
    this.outfit = id;

    const rig = this._outfitRig;
    if (rig) {
      if (id === 'winter') {
        rig.garmentPrimaryMat.color.setHex(0x1a1d24);
        rig.garmentPrimaryMat.roughness = 0.62;
        rig.garmentTrimMat.color.setHex(0x12151b);
        rig.garmentTrimMat.roughness = 0.68;
      } else if (id === 'grad') {
        rig.garmentPrimaryMat.color.setHex(0x121216);
        rig.garmentPrimaryMat.roughness = 0.90;
        rig.garmentTrimMat.color.setHex(0x0d0d10);
        rig.garmentTrimMat.roughness = 0.92;
      } else {
        // Classic Carnelian palette for 'hoodie' and 'hockey'
        rig.garmentPrimaryMat.color.setHex(0xb31b1b);
        rig.garmentPrimaryMat.roughness = id === 'hockey' ? 0.66 : 0.78;
        rig.garmentTrimMat.color.setHex(0x861111);
        rig.garmentTrimMat.roughness = id === 'hockey' ? 0.72 : 0.85;
      }

      // Sync cached garment base color/roughness for weather-reactive wet sheen
      this._bearGarmentBaseColor.copy(rig.garmentPrimaryMat.color);
      this._bearGarmentDarkColor.copy(rig.garmentPrimaryMat.color).multiplyScalar(0.45);
      this._bearGarmentBaseRoughness = rig.garmentPrimaryMat.roughness;

      const showHoodieParts = id === 'hoodie';
      for (let i = 0; i < rig.hoodieOnlyMeshes.length; i++) {
        rig.hoodieOnlyMeshes[i].visible = showHoodieParts;
      }

      const showEmblems = id === 'hoodie' || id === 'hockey';
      for (let i = 0; i < rig.emblemMeshes.length; i++) {
        rig.emblemMeshes[i].visible = showEmblems;
      }

      for (const [key, grpList] of Object.entries(rig.groups)) {
        const vis = key === id;
        for (let i = 0; i < grpList.length; i++) {
          grpList[i].visible = vis;
        }
      }
    }

    this._syncFirstPersonVisibility();

    if (persist) {
      try {
        window.localStorage.setItem(BEAR_OUTFIT_STORAGE_KEY, id);
      } catch {
        // Ignore storage errors
      }
    }

    if (fx && prev !== id && this._particles) {
      this._squashY = 1.15;
      this._squashVel = 1.1;
      this._earBounce = Math.max(this._earBounce, 0.85);
      for (let i = 0; i < 8; i++) {
        const ang = (i / 8) * Math.PI * 2 + Math.random() * 0.35;
        const spd = 1.6 + Math.random() * 1.5;
        const isWhite = (i & 1) === 0;
        this._spawnParticle(
          this.pos.x + Math.cos(ang) * 0.32,
          this.pos.y + 1.35 + Math.random() * 0.45,
          this.pos.z + Math.sin(ang) * 0.32,
          Math.cos(ang) * spd,
          1.7 + Math.random() * 1.6,
          Math.sin(ang) * spd,
          0.48 + Math.random() * 0.2,
          0.20,
          -0.16,
          isWhite ? 0.98 : 0.78, isWhite ? 0.98 : 0.14, isWhite ? 0.98 : 0.14,
          isWhite ? 0.92 : 1.0,  isWhite ? 0.94 : 0.36, isWhite ? 0.98 : 0.28
        );
      }
    }

    return this.outfit;
  }

  cycleOutfit() {
    const idx = BEAR_OUTFIT_ORDER.indexOf(this.outfit);
    const next = BEAR_OUTFIT_ORDER[(idx + 1) % BEAR_OUTFIT_ORDER.length];
    return this.setOutfit(next, { persist: true, fx: true });
  }

  getTelemetrySnapshot() {
    const snap = this._telemetrySnap;
    const mode = this.mode;
    const cfg = MODE_CONFIG[mode] || MODE_CONFIG.walk;
    const absSpd = Math.abs(this.speed);

    snap.active = mode !== 'walk';
    snap.mode = mode;
    snap.modeLabel = MODE_SHORT_LABEL[mode] || 'BEAR';
    snap.mph = Math.round(absSpd * 2.237);
    snap.speedNorm = clamp(absSpd / cfg.sprintSpeed, 0, 1);
    snap.altitude = Math.round(this.altitude);
    snap.vy = Math.round(this.vy);
    snap.gradePct = Math.round(Math.tan(this._slope.pitch) * 100);
    snap.boost = this._isBoosting;
    snap.airBrake = this._isAirBraking;
    snap.braking = this._isBraking;
    snap.grounded = this.grounded;

    if (this.speed < -0.5) {
      snap.gear = 'R';
    } else if (absSpd < 0.5) {
      snap.gear = 'N';
    } else if (this._isBoosting && absSpd >= cfg.maxSpeed * 0.92) {
      snap.gear = 'OD';
    } else {
      const g = clamp(Math.floor((absSpd / cfg.maxSpeed) * 6) + 1, 1, 6);
      snap.gear = String(g);
    }

    if (this._isAirBraking) {
      snap.flightState = 'BRAKE';
    } else if (this._isBoosting && !this.grounded) {
      snap.flightState = 'BOOST';
    } else if (this.vy > 1.5) {
      snap.flightState = 'CLIMB';
    } else if (this.vy < -1.5) {
      snap.flightState = 'DESC';
    } else if (this.grounded || absSpd < 5) {
      snap.flightState = 'HOVER';
    } else {
      snap.flightState = 'CRUISE';
    }

    return snap;
  }

  _wrapSteerPivot(model, wheelIndex, modeKey) {
    if (!model || !model.wheels || !model.wheels[wheelIndex]) return;
    const wheel = model.wheels[wheelIndex];
    const parent = wheel.parent || model.group;
    const pivot = new THREE.Group();
    pivot.name = `${modeKey}_steerPivot_${wheelIndex}`;
    pivot.position.copy(wheel.position);
    wheel.position.set(0, 0, 0);
    parent.remove(wheel);
    pivot.add(wheel);
    parent.add(pivot);
    this._vehicleRig.steerPivots[modeKey].push(pivot);
  }

  _addNoShadowMesh(parent, geo, mat, x, y, z, rx = 0, ry = 0, rz = 0) {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    if (rx || ry || rz) m.rotation.set(rx, ry, rz);
    m.castShadow = false;
    m.receiveShadow = false;
    parent.add(m);
    return m;
  }

  _enhanceVehicles() {
    const carnelianMat = new THREE.MeshPhysicalMaterial({
      color: 0xb31b1b,
      roughness: 0.24,
      metalness: 0.22,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
    });
    const caliperMat = new THREE.MeshPhysicalMaterial({
      color: 0xd92626,
      roughness: 0.28,
      metalness: 0.22,
      clearcoat: 0.85,
      clearcoatRoughness: 0.12,
    });
    const addCaliper = (parent, x, y, z, radius, side) => {
      const geo = new THREE.BoxGeometry(0.056, radius * 0.36, radius * 0.22);
      this._addNoShadowMesh(
        parent,
        geo,
        caliperMat,
        x + side * 0.036,
        y + radius * 0.10,
        z - radius * 0.42
      );
    };
    const whiteMat = new THREE.MeshStandardMaterial({
      color: 0xfafaf8,
      roughness: 0.32,
      metalness: 0.14,
    });
    const chromeMat = new THREE.MeshStandardMaterial({
      color: 0xdce2e8,
      roughness: 0.16,
      metalness: 0.92,
    });
    const darkMetalMat = new THREE.MeshStandardMaterial({
      color: 0x1b1e24,
      roughness: 0.52,
      metalness: 0.65,
    });
    const wireMat = new THREE.MeshStandardMaterial({
      color: 0x262930,
      roughness: 0.42,
      metalness: 0.78,
    });
    const amberReflectMat = new THREE.MeshStandardMaterial({
      color: 0xffb300,
      emissive: 0xff9d00,
      emissiveIntensity: 0.9,
      roughness: 0.2,
    });
    const emeraldFinMat = new THREE.MeshStandardMaterial({
      color: 0x12a858,
      emissive: 0x0b5e30,
      emissiveIntensity: 0.55,
      roughness: 0.22,
      metalness: 0.45,
    });

    // --- 1. CORNELL BIKE: front wheel steer pivot + basket, notebook, bell, frame bands, spoke reflectors ---
    const bike = this.models.bike;
    if (bike && bike.group) {
      this._wrapSteerPivot(bike, 0, 'bike');
      const bikeBody = bike.bodyGroup || bike.group;

      // Front wire campus basket mounted cleanly below headlight lens (hlLens at y=0.94, z=-0.492)
      const bikeSteer = bike.steerGroup || bikeBody;
      const steerOffY = bike.steerGroup ? bike.steerGroup.position.y : 0;
      const steerOffZ = bike.steerGroup ? bike.steerGroup.position.z : 0;
      const basket = new THREE.Group();
      basket.name = 'CornellBikeBasket';
      basket.position.set(0, 0.78 - steerOffY, -0.58 - steerOffZ);

      // Base tray & corner struts
      this._addNoShadowMesh(basket, new THREE.BoxGeometry(0.24, 0.012, 0.17), wireMat, 0, -0.075, 0);
      for (const sx of [-0.115, 0.115]) {
        for (const sz of [-0.08, 0.08]) {
          this._addNoShadowMesh(basket, new THREE.CylinderGeometry(0.006, 0.006, 0.15, 6), wireMat, sx, 0, sz);
        }
      }
      // Horizontal wire rails (top & mid)
      for (const ry of [-0.01, 0.07]) {
        this._addNoShadowMesh(basket, new THREE.BoxGeometry(0.24, 0.01, 0.01), wireMat, 0, ry, -0.08);
        this._addNoShadowMesh(basket, new THREE.BoxGeometry(0.24, 0.01, 0.01), wireMat, 0, ry, 0.08);
        this._addNoShadowMesh(basket, new THREE.BoxGeometry(0.01, 0.01, 0.17), wireMat, -0.115, ry, 0);
        this._addNoShadowMesh(basket, new THREE.BoxGeometry(0.01, 0.01, 0.17), wireMat, 0.115, ry, 0);
      }
      // Support brackets back to head tube
      for (const sx of [-0.06, 0.06]) {
        this._addNoShadowMesh(basket, new THREE.BoxGeometry(0.012, 0.012, 0.14), wireMat, sx, 0.04, 0.11);
      }
      // Carnelian Cornell notebook with crisp white spine pages nestled inside basket
      const notebook = new THREE.Group();
      notebook.position.set(0.01, -0.01, 0.005);
      notebook.rotation.set(0.22, 0.12, -0.14);
      this._addNoShadowMesh(notebook, new THREE.BoxGeometry(0.15, 0.11, 0.024), carnelianMat, 0, 0, 0);
      this._addNoShadowMesh(notebook, new THREE.BoxGeometry(0.14, 0.095, 0.016), whiteMat, 0.006, 0.004, 0);
      this._addNoShadowMesh(notebook, new THREE.BoxGeometry(0.06, 0.02, 0.027), whiteMat, 0, 0.015, 0);
      basket.add(notebook);
      bikeSteer.add(basket);

      // Chrome handlebar bell (stemTop at y=1.02, z=-0.37)
      this._addNoShadowMesh(bikeSteer, new THREE.CylinderGeometry(0.026, 0.028, 0.016, 12), chromeMat, 0.14, 1.044 - steerOffY, -0.37 - steerOffZ);
      this._addNoShadowMesh(bikeSteer, new THREE.SphereGeometry(0.026, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), chromeMat, 0.14, 1.05 - steerOffY, -0.37 - steerOffZ);
      this._addNoShadowMesh(bikeSteer, new THREE.BoxGeometry(0.018, 0.008, 0.01), darkMetalMat, 0.115, 1.044 - steerOffY, -0.36 - steerOffZ);

      // Carnelian-and-white frame accent bands on top tube & down tube
      this._addNoShadowMesh(bikeBody, new THREE.CylinderGeometry(0.0235, 0.0235, 0.07, 10), whiteMat, 0, 0.858, -0.08, Math.PI / 2 - 0.065, 0, 0);
      this._addNoShadowMesh(bikeBody, new THREE.CylinderGeometry(0.0242, 0.0242, 0.025, 10), carnelianMat, 0, 0.858, -0.08, Math.PI / 2 - 0.065, 0, 0);
      this._addNoShadowMesh(bikeBody, new THREE.CylinderGeometry(0.0275, 0.0275, 0.065, 10), whiteMat, 0, 0.49, -0.11, 0.92, 0, 0);

      // Spoke reflectors inside both wheels (rotate cleanly with wheel.rotation.x)
      const reflGeo = new THREE.BoxGeometry(0.018, 0.065, 0.026);
      for (const w of bike.wheels) {
        this._addNoShadowMesh(w, reflGeo, amberReflectMat, 0, 0.21, 0);
        this._addNoShadowMesh(w, reflGeo, whiteMat, 0, -0.21, 0);
      }
    }

    // --- 2. BIG RED ROADSTER: front wheel steer pivots + twin white racing stripes, chrome mirrors, exhaust tips ---
    const car = this.models.car;
    if (car && car.group) {
      this._wrapSteerPivot(car, 0, 'car');
      this._wrapSteerPivot(car, 1, 'car');
      const carBody = car.bodyGroup || car.group;
      // Non-spinning red brake calipers (fronts on steer pivots, rears on bodyGroup)
      const carR = WHEEL_RADIUS.car;
      if (this._vehicleRig.steerPivots.car[0]) addCaliper(this._vehicleRig.steerPivots.car[0], 0, 0, 0, carR, -1);
      if (this._vehicleRig.steerPivots.car[1]) addCaliper(this._vehicleRig.steerPivots.car[1], 0, 0, 0, carR, 1);
      for (let wi = 2; wi < (car.wheels?.length || 0); wi++) {
        const wp = car.wheels[wi].position;
        addCaliper(carBody, wp.x, wp.y, wp.z, carR, Math.sign(wp.x) || 1);
      }

      // Twin crisp white racing stripes along hood & rear trunk (Carnelian center divider over base stripe + twin raised white bands)
      this._addNoShadowMesh(carBody, new THREE.BoxGeometry(0.075, 0.022, 1.59), carnelianMat, 0, 1.070, -1.12);
      this._addNoShadowMesh(carBody, new THREE.BoxGeometry(0.075, 0.022, 0.97), carnelianMat, 0, 1.030, 1.48);
      for (const s of [-1, 1]) {
        this._addNoShadowMesh(carBody, new THREE.BoxGeometry(0.115, 0.021, 1.585), whiteMat, s * 0.135, 1.070, -1.12);
        this._addNoShadowMesh(carBody, new THREE.BoxGeometry(0.115, 0.021, 0.965), whiteMat, s * 0.135, 1.030, 1.48);

        // Chrome side-view mirrors flanking the windshield
        this._addNoShadowMesh(carBody, new THREE.CylinderGeometry(0.014, 0.016, 0.11, 8), chromeMat, s * 0.84, 1.03, -0.44, 0, 0, -s * 0.35);
        this._addNoShadowMesh(carBody, new THREE.BoxGeometry(0.13, 0.085, 0.055), chromeMat, s * 0.90, 1.09, -0.44, 0, -s * 0.12, 0);

        // Extended twin rear chrome exhaust tips with dark inner bore
        this._addNoShadowMesh(carBody, new THREE.CylinderGeometry(0.048, 0.044, 0.16, 12), chromeMat, s * 0.52, 0.30, 2.13, Math.PI / 2, 0, 0);
        this._addNoShadowMesh(carBody, new THREE.CylinderGeometry(0.034, 0.034, 0.03, 10), darkMetalMat, s * 0.52, 0.30, 2.20, Math.PI / 2, 0, 0);
      }
    }

    // --- 3. TCAT ROUTE 30: front wheel steer pivots + 2-bike front rack trays, roofline stripe, side LED strip, high-mount brake bar ---
    const tcat = this.models.tcat;
    if (tcat && tcat.group) {
      this._wrapSteerPivot(tcat, 0, 'tcat');
      this._wrapSteerPivot(tcat, 1, 'tcat');
      const tcatBody = tcat.bodyGroup || tcat.group;
      // Non-spinning red brake calipers (fronts on steer pivots, rears on bodyGroup)
      const tcatR = WHEEL_RADIUS.tcat;
      if (this._vehicleRig.steerPivots.tcat[0]) addCaliper(this._vehicleRig.steerPivots.tcat[0], 0, 0, 0, tcatR, -1);
      if (this._vehicleRig.steerPivots.tcat[1]) addCaliper(this._vehicleRig.steerPivots.tcat[1], 0, 0, 0, tcatR, 1);
      for (let wi = 2; wi < (tcat.wheels?.length || 0); wi++) {
        const wp = tcat.wheels[wi].position;
        addCaliper(tcatBody, wp.x, wp.y, wp.z, tcatR, Math.sign(wp.x) || 1);
      }

      // Front 2-bike transit rack wheel trays mounted to front bumper (bikeRackBar at y=0.72, z=-4.54)
      const rackGroup = new THREE.Group();
      rackGroup.name = 'TCATFrontBikeRack';
      for (const tz of [-4.65, -4.82]) {
        // Main wheel channel tray
        this._addNoShadowMesh(rackGroup, new THREE.BoxGeometry(1.74, 0.038, 0.095), darkMetalMat, 0, 0.63, tz);
        // Wheel hoop cradles at both ends
        for (const sx of [-0.66, 0.66]) {
          this._addNoShadowMesh(rackGroup, new THREE.TorusGeometry(0.09, 0.012, 6, 12, Math.PI), chromeMat, sx, 0.65, tz);
        }
      }
      for (const sx of [-0.52, 0.52]) {
        this._addNoShadowMesh(rackGroup, new THREE.BoxGeometry(0.045, 0.045, 0.38), darkMetalMat, sx, 0.62, -4.65);
      }
      tcatBody.add(rackGroup);

      // Carnelian-and-white upper roofline trim stripe + side amber Route 30 LED strip
      const sideLedMat = new THREE.MeshStandardMaterial({
        color: 0xffb824,
        emissive: 0xff9e00,
        emissiveIntensity: 1.5,
        roughness: 0.2,
      });
      for (const s of [-1, 1]) {
        this._addNoShadowMesh(tcatBody, new THREE.BoxGeometry(0.025, 0.11, 8.66), carnelianMat, s * 1.272, 2.93, 0);
        this._addNoShadowMesh(tcatBody, new THREE.BoxGeometry(0.028, 0.035, 8.66), whiteMat, s * 1.274, 2.86, 0);
        // Side amber Route 30 LED destination strip near front doors
        this._addNoShadowMesh(tcatBody, new THREE.BoxGeometry(0.03, 0.18, 1.05), darkMetalMat, s * 1.275, 2.74, -2.92);
        this._addNoShadowMesh(tcatBody, new THREE.BoxGeometry(0.034, 0.11, 0.94), sideLedMat, s * 1.278, 2.74, -2.92);
      }

      // High-mount rear brake bar wired into tcat.taillights
      const highBrakeMat = new THREE.MeshStandardMaterial({
        color: 0xff2020,
        emissive: 0xff1111,
        emissiveIntensity: 1.8,
        roughness: 0.16,
      });
      this._addNoShadowMesh(tcatBody, new THREE.BoxGeometry(1.18, 0.11, 0.04), darkMetalMat, 0, 2.86, 4.39);
      const highBrakeBar = this._addNoShadowMesh(tcatBody, new THREE.BoxGeometry(1.08, 0.068, 0.048), highBrakeMat, 0, 2.86, 4.405);
      if (tcat.taillights) {
        tcat.taillights.push(highBrakeBar);
      }
    }

    // --- 4. DRAGON ROCKET: front wheel steer pivot + dorsal dragon fins + additive ground underglow disc (0 PointLights) ---
    const dragon = this.models.dragon;
    if (dragon && dragon.group) {
      this._wrapSteerPivot(dragon, 0, 'dragon');
      const dragonBody = dragon.bodyGroup || dragon.group;
      // Non-spinning red brake calipers (front on steer pivot, rear on bodyGroup)
      const dragonR = WHEEL_RADIUS.dragon;
      if (this._vehicleRig.steerPivots.dragon[0]) addCaliper(this._vehicleRig.steerPivots.dragon[0], 0, 0, 0, dragonR, 1);
      if (dragon.wheels && dragon.wheels[1]) {
        const wp = dragon.wheels[1].position;
        addCaliper(dragonBody, wp.x, wp.y, wp.z, dragonR, 1);
      }

      // Sculpted emerald-and-Carnelian dorsal dragon fins along the spine cowling (upperSpine top at y=0.91)
      const finSpecs = [
        { z: -0.52, h: 0.21, mat: emeraldFinMat },
        { z: -0.26, h: 0.25, mat: carnelianMat },
        { z: 0.02, h: 0.22, mat: emeraldFinMat },
        { z: 0.30, h: 0.17, mat: carnelianMat },
      ];
      for (const f of finSpecs) {
        this._addNoShadowMesh(
          dragonBody,
          new THREE.ConeGeometry(0.052, f.h, 4),
          f.mat,
          0,
          0.91 + f.h * 0.38,
          f.z,
          0.52,
          0,
          0
        );
      }

      // Subtle additive ground underglow halo disc (0 PointLights)
      const underglowMat = new THREE.MeshBasicMaterial({
        color: 0xff2820,
        transparent: true,
        opacity: 0.16,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      const underglow = this._addNoShadowMesh(
        dragon.group,
        new THREE.CircleGeometry(1.05, 24),
        underglowMat,
        0,
        0.04,
        -0.04,
        -Math.PI / 2,
        0,
        0
      );
      underglow.name = 'DragonUnderglowDisc';
      this._vehicleRig.dragonUnderglow = underglow;
    }
  }

  _createHeadlightBeam(radius, length, x, y, z) {
    const geo = new THREE.ConeGeometry(radius, length, 16, 1, true);
    // Orient apex at local origin (0,0,0) and open cone expanding forward along -Z
    geo.rotateX(Math.PI / 2);
    geo.translate(0, 0, -length * 0.5);
    const mat = new THREE.MeshBasicMaterial({
      color: 0xfff0c4,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const cone = new THREE.Mesh(geo, mat);
    cone.position.set(x, y, z);
    cone.rotation.x = -0.075;
    cone.castShadow = false;
    cone.receiveShadow = false;
    cone.visible = false;
    return cone;
  }

  _initVehicleLighting() {
    const lights = {
      beams: { bike: [], car: [], tcat: [], dragon: [] },
      headlightMats: { bike: [], car: [], tcat: [], dragon: [] },
      drlMats: { bike: [], car: [], tcat: [], dragon: [] },
      taillightMats: { bike: [], car: [], tcat: [], dragon: [] },
      markerMats: { bike: [], car: [], tcat: [], dragon: [] },
      neonMats: [],
      tcatCabinMats: [],
      tcatCabinMeshes: [],
    };

    const cacheMat = (mat, list) => {
      if (!mat || mat.emissiveIntensity === undefined) return;
      if (mat.userData._baseEmissive === undefined) {
        mat.userData._baseEmissive = mat.emissiveIntensity;
      }
      if (mat.userData._baseEnvMapIntensity === undefined) {
        mat.userData._baseEnvMapIntensity = Number.isFinite(mat.envMapIntensity) ? mat.envMapIntensity : 1.0;
      }
      if (mat.emissive && mat.userData._baseEmissiveHex === undefined) {
        mat.userData._baseEmissiveHex = mat.emissive.getHex();
      }
      if (!list.includes(mat)) list.push(mat);
    };

    // Bike: 1 focused headlight beam + discover headlight lens & rear reflector materials
    const bike = this.models.bike;
    if (bike && bike.group) {
      const bBeamParent = bike.steerGroup || bike.bodyGroup || bike.group;
      const bOffY = bike.steerGroup ? bike.steerGroup.position.y : 0;
      const bOffZ = bike.steerGroup ? bike.steerGroup.position.z : 0;
      const bBeam = this._createHeadlightBeam(0.70, 4.2, 0, 0.94 - bOffY, -0.50 - bOffZ);
      bBeamParent.add(bBeam);
      lights.beams.bike.push(bBeam);

      if (bike.headlights) {
        for (const hl of bike.headlights) cacheMat(hl.material, lights.headlightMats.bike);
      }
      if (bike.drlLights) {
        for (const drl of bike.drlLights) cacheMat(drl.material, lights.drlMats.bike);
      }
      if (bike.taillights) {
        for (const tl of bike.taillights) cacheMat(tl.material, lights.taillightMats.bike);
      }
      bike.group.traverse((obj) => {
        if (!obj.isMesh || !obj.material || !obj.material.emissive) return;
        const hex = obj.material.emissive.getHex();
        if (hex === 0xffe4a0 || hex === 0xffe6a8) cacheMat(obj.material, lights.headlightMats.bike);
        else if (hex === 0xff1e1e) cacheMat(obj.material, lights.taillightMats.bike);
      });
    }

    // Big Red Roadster: 2 warm beams + headlight/taillight/marker materials
    const car = this.models.car;
    if (car && car.group) {
      const carBeamParent = car.bodyGroup || car.group;
      for (const s of [-1, 1]) {
        const cBeam = this._createHeadlightBeam(1.05, 6.4, s * 0.72, 0.88, -1.99);
        carBeamParent.add(cBeam);
        lights.beams.car.push(cBeam);
      }
      for (const hl of car.headlights || []) cacheMat(hl.material, lights.headlightMats.car);
      for (const drl of car.drlLights || []) cacheMat(drl.material, lights.drlMats.car);
      for (const tl of car.taillights || []) cacheMat(tl.material, lights.taillightMats.car);
      for (const mk of car.markers || []) cacheMat(mk.material, lights.markerMats.car);
    }

    // TCAT Route 30: 2 wide transit beams + warm interior cabin window glow planes
    const tcat = this.models.tcat;
    if (tcat && tcat.group) {
      const tcatBeamParent = tcat.bodyGroup || tcat.group;
      for (const s of [-1, 1]) {
        const tBeam = this._createHeadlightBeam(1.35, 7.8, s * 0.92, 0.90, -4.40);
        tcatBeamParent.add(tBeam);
        lights.beams.tcat.push(tBeam);
      }
      for (const hl of tcat.headlights || []) cacheMat(hl.material, lights.headlightMats.tcat);
      for (const tl of tcat.taillights || []) cacheMat(tl.material, lights.taillightMats.tcat);
      for (const mk of tcat.markers || []) cacheMat(mk.material, lights.markerMats.tcat);

      const cabinMat = new THREE.MeshBasicMaterial({
        color: 0xffdf9a,
        transparent: true,
        opacity: 0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      lights.tcatCabinMats.push(cabinMat);

      const paneGeo = new THREE.PlaneGeometry(1.18, 0.84);
      for (const s of [-1, 1]) {
        for (let i = 0; i < 5; i++) {
          const zPos = -2.45 + i * 1.40;
          const glow = this._addNoShadowMesh(
            tcatBeamParent,
            paneGeo,
            cabinMat,
            s * 1.294,
            2.10,
            zPos,
            0,
            s > 0 ? Math.PI / 2 : -Math.PI / 2,
            0
          );
          glow.visible = false;
          lights.tcatCabinMeshes.push(glow);
        }
      }
      // Subtle warm glow on rear passenger window too
      const rearGlow = this._addNoShadowMesh(
        tcatBeamParent,
        new THREE.PlaneGeometry(1.98, 0.74),
        cabinMat,
        0,
        2.26,
        4.412
      );
      rearGlow.visible = false;
      lights.tcatCabinMeshes.push(rearGlow);
    }

    // Dragon Rocket: 1 sleek nose beam + explicit emerald eyes & dedicated rear brake optic (wheel neon stays on neonMats)
    const dragon = this.models.dragon;
    if (dragon && dragon.group) {
      const dBeam = this._createHeadlightBeam(0.88, 6.2, 0, 0.84, -1.46);
      (dragon.bodyGroup || dragon.group).add(dBeam);
      lights.beams.dragon.push(dBeam);

      const hasExplicitHl = !!(dragon.headlights && dragon.headlights.length);
      const hasExplicitTl = !!(dragon.taillights && dragon.taillights.length);
      if (hasExplicitHl) {
        for (const hl of dragon.headlights) cacheMat(hl.material, lights.headlightMats.dragon);
      }
      if (hasExplicitTl) {
        for (const tl of dragon.taillights) cacheMat(tl.material, lights.taillightMats.dragon);
      }

      dragon.group.traverse((obj) => {
        if (!obj.isMesh || !obj.material || !obj.material.emissive) return;
        const hex = obj.material.emissive.getHex();
        if (hex === 0x1ce076) {
          if (!hasExplicitHl) cacheMat(obj.material, lights.headlightMats.dragon);
        } else if (hex === 0xff1e1e) {
          cacheMat(obj.material, lights.neonMats);
          if (!hasExplicitTl) cacheMat(obj.material, lights.taillightMats.dragon);
        }
      });
    }

    this._vehicleLights = lights;
  }

  _updateVehicleLighting(dt, t, braking, boost) {
    const L = this._vehicleLights;
    if (!L) return;

    const weather = (typeof window !== 'undefined' && window.__CORNELL__?.weather) || null;
    const preset = weather?.timePreset || 'sunset';
    const rawHours = weather?.timeHours;

    // Continuous golden-hour/dusk factor from timeHours (16:30-19:30 dusk, 5:12-7:48 dawn) with preset fallback
    let dusk;
    if (Number.isFinite(rawHours)) {
      const h = ((rawHours % 24) + 24) % 24;
      const eve = smoothstep(16.5, 19.5, h);
      const dawn = 1 - smoothstep(5.2, 7.8, h);
      dusk = Math.max(eve, dawn);
    } else {
      dusk = preset === 'night' ? 1.0 : (preset === 'day' ? 0.0 : 0.58);
    }

    // Rain & winter snowstorm overcast visibility boosts engage beams, markers & cabin glow smoothly
    const isRain = weather?.weather === 'rain';
    const rainWet = isRain
      ? clamp(weather.rainWetness ?? 0.85, 0.35, 1.0)
      : clamp(weather?.rainWetness ?? 0, 0, 1) * 0.4;
    const rainBoost = isRain ? (0.38 * rainWet) : (0.18 * rainWet);
    const snowBoost = weather?.weather === 'winter' ? 0.30 : 0;
    const weatherBoost = clamp(Math.max(rainBoost, snowBoost) + Math.min(rainBoost, snowBoost) * 0.25, 0, 0.48);
    const lightFactor = clamp(dusk + weatherBoost * (1 - dusk * 0.65), 0, 1);

    const targetBeam = 0.24 * lightFactor;
    const targetCabin = 0.34 * lightFactor;
    const targetGlow = 0.55 + 0.95 * lightFactor;

    // Asymmetric response: fast turn-on (11/s) when darkening/weather shifts, smooth fade-off (4.5/s) when brightening
    const beamRate = targetBeam > this._todBeamOpacity ? 11.0 : 4.5;
    const cabinRate = targetCabin > this._todCabinOpacity ? 11.0 : 4.5;
    const glowRate = targetGlow > this._todGlowScale ? 11.0 : 4.5;
    this._todBeamOpacity += (targetBeam - this._todBeamOpacity) * (1 - Math.exp(-beamRate * dt));
    this._todCabinOpacity += (targetCabin - this._todCabinOpacity) * (1 - Math.exp(-cabinRate * dt));
    this._todGlowScale += (targetGlow - this._todGlowScale) * (1 - Math.exp(-glowRate * dt));

    // Subtle high-beam / boost headlamp flare (+22% lens emissive, +18% beam cone opacity)
    const flareTarget = (boost && Math.abs(this.speed) > 6) ? 1 : 0;
    const flareRate = flareTarget > this._highBeamFlare ? 12.0 : 6.0;
    this._highBeamFlare += (flareTarget - this._highBeamFlare) * (1 - Math.exp(-flareRate * dt));
    if (this._highBeamFlare < 0.001 && flareTarget === 0) this._highBeamFlare = 0;

    const todNorm = clamp((this._todGlowScale - 0.55) / 0.95, 0, 1);
    const beamOpacity = this._todBeamOpacity * (1 + 0.18 * this._highBeamFlare);
    const showBeams = beamOpacity >= 0.01;
    const mode = this.mode;

    // Update headlight beam cones for active vehicle
    const activeBeams = L.beams[mode];
    if (activeBeams) {
      for (let i = 0; i < activeBeams.length; i++) {
        const cone = activeBeams[i];
        cone.visible = showBeams;
        if (showBeams) cone.material.opacity = beamOpacity;
      }
    }

    // Update headlight emissives with boost flare & wet/dusk dielectric lens sheen
    const hlMats = L.headlightMats[mode];
    if (hlMats) {
      const hlFlare = 1 + 0.22 * this._highBeamFlare;
      const hlSheen = 1 + 0.22 * rainWet + 0.14 * dusk + 0.16 * this._highBeamFlare;
      const colorShift = 0.22 * this._highBeamFlare;
      for (let i = 0; i < hlMats.length; i++) {
        const m = hlMats[i];
        m.emissiveIntensity = (m.userData._baseEmissive ?? 1.8) * this._todGlowScale * hlFlare;
        m.envMapIntensity = (m.userData._baseEnvMapIntensity ?? 1.65) * hlSheen;
        if (m.emissive && m.userData._baseEmissiveHex !== undefined) {
          this._hlBaseColor.setHex(m.userData._baseEmissiveHex);
          m.emissive.copy(this._hlBaseColor).lerp(this._hlBoostColor, colorShift);
        }
      }
    }

    // Update Daytime Running Light (DRL) brow strips / halos
    const drlMats = L.drlMats[mode];
    if (drlMats) {
      const drlScale = (0.85 + 0.45 * todNorm) * (1 + 0.14 * this._highBeamFlare);
      const drlSheen = 1 + 0.18 * rainWet + 0.10 * dusk + 0.10 * this._highBeamFlare;
      for (let i = 0; i < drlMats.length; i++) {
        const m = drlMats[i];
        m.emissiveIntensity = (m.userData._baseEmissive ?? 1.35) * drlScale;
        m.envMapIntensity = (m.userData._baseEnvMapIntensity ?? 1.65) * drlSheen;
      }
    }

    // Update amber side & roof clearance markers cleanly across day/dusk/snow
    const mkMats = L.markerMats[mode];
    if (mkMats) {
      const mkScale = 0.45 + 0.95 * todNorm;
      for (let i = 0; i < mkMats.length; i++) {
        const m = mkMats[i];
        m.emissiveIntensity = (m.userData._baseEmissive ?? 1.25) * mkScale;
      }
    }

    // Crisp fast-attack (28/s) / smooth-release (10/s) brake-light envelope (deduplicated across all vehicles)
    const brakeRate = braking ? 28.0 : 10.0;
    this._brakeGlow += ((braking ? 1 : 0) - this._brakeGlow) * (1 - Math.exp(-brakeRate * dt));
    if (this._brakeGlow < 0.001 && !braking) this._brakeGlow = 0;

    // Sharpened daytime (0.38) vs dusk/night (1.35) running tail & crisp 3.9 brake peak + ruby-red brake shift
    const runningTail = 0.38 + (1.35 - 0.38) * todNorm;
    const tlMats = L.taillightMats[mode];
    if (tlMats) {
      const tlSheen = 1 + 0.20 * rainWet + 0.12 * dusk + 0.12 * this._brakeGlow;
      for (let i = 0; i < tlMats.length; i++) {
        const m = tlMats[i];
        const baseRatio = clamp((m.userData._baseEmissive ?? 1.65) / 1.65, 0.35, 1.25);
        const base = runningTail * baseRatio;
        const peak = Math.max(base * 2.2, 3.9 * Math.max(0.85, baseRatio));
        m.emissiveIntensity = base + (peak - base) * this._brakeGlow;
        m.envMapIntensity = (m.userData._baseEnvMapIntensity ?? 1.65) * tlSheen;
        if (m.emissive) {
          m.emissive.copy(this._tlRunColor).lerp(this._tlBrakeColor, this._brakeGlow);
        }
      }
    }

    // TCAT warm interior cabin window glow
    if (mode === 'tcat') {
      const showCabin = this._todCabinOpacity >= 0.01;
      for (let i = 0; i < L.tcatCabinMats.length; i++) {
        L.tcatCabinMats[i].opacity = this._todCabinOpacity;
      }
      for (let i = 0; i < L.tcatCabinMeshes.length; i++) {
        L.tcatCabinMeshes[i].visible = showCabin;
      }
    }

    // Dragon Rocket pulsing additive ground underglow disc (0 PointLights)
    if (mode === 'dragon' && this._vehicleRig.dragonUnderglow) {
      const ug = this._vehicleRig.dragonUnderglow;
      const pulse = 0.85 + Math.sin(t * (boost ? 18 : 6)) * 0.15;
      const todFactor = 0.55 + clamp((this._todGlowScale - 0.55) / 0.95, 0, 1) * 0.80;
      const baseOp = boost ? 0.30 : 0.14;
      ug.material.opacity = clamp(baseOp * todFactor * pulse, 0.04, 0.42);
      const sc = boost ? 1.18 + Math.sin(t * 20) * 0.06 : 1.0;
      ug.scale.set(sc, sc, 1);
    }
  }

  _cacheTaillightDefaults(model) {
    if (!model || !model.taillights) return;
    for (const tl of model.taillights) {
      if (tl.material && tl.material.userData._baseEmissive === undefined) {
        tl.material.userData._baseEmissive = tl.material.emissiveIntensity ?? 1.0;
      }
    }
  }

  _setTaillightBrake(model, braking) {
    if (!model || !model.taillights) return;
    const todNorm = clamp(((this._todGlowScale ?? 1.0) - 0.55) / 0.95, 0, 1);
    const runningTail = 0.38 + (1.35 - 0.38) * todNorm;
    const glow = typeof braking === 'number' ? clamp(braking, 0, 1) : (braking ? 1 : 0);
    for (const tl of model.taillights) {
      if (!tl.material) continue;
      const baseRatio = clamp((tl.material.userData._baseEmissive ?? 1.65) / 1.65, 0.35, 1.25);
      const base = runningTail * baseRatio;
      const peak = Math.max(base * 2.2, 3.9 * Math.max(0.85, baseRatio));
      tl.material.emissiveIntensity = base + (peak - base) * glow;
      if (tl.material.emissive) {
        tl.material.emissive.copy(this._tlRunColor).lerp(this._tlBrakeColor, glow);
      }
    }
  }

  _setReverseLights(model, glow) {
    if (!model || !model.reverseLights) return;
    const todNorm = clamp(((this._todGlowScale ?? 1.0) - 0.55) / 0.95, 0, 1);
    const peak = REVERSE_LIGHT_ON * (0.88 + 0.24 * todNorm);
    for (let i = 0; i < model.reverseLights.length; i++) {
      const mat = model.reverseLights[i].material;
      const base = mat.userData._baseEmissive ?? 0;
      mat.emissiveIntensity = base + (peak - base) * glow;
    }
  }

  _initLandingRings() {
    const geo = new THREE.RingGeometry(0.45, 0.88, 24);
    geo.rotateX(-Math.PI / 2);
    this._landingRings = [];
    for (let i = 0; i < LANDING_RING_POOL; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: 0xffffff,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.castShadow = false;
      mesh.receiveShadow = false;
      mesh.visible = false;
      this.scene.add(mesh);
      this._landingRings.push({
        mesh,
        mat,
        active: false,
        age: 0,
        life: 0.48,
        maxScale: 2.8,
      });
    }
    this._landingRingCursor = 0;
  }

  _spawnLandingRing(x, y, z, maxScale = 2.8, tintHex = 0xede6da) {
    if (!this._landingRings || !this._landingRings.length) return;
    const slot = this._landingRings[this._landingRingCursor];
    this._landingRingCursor = (this._landingRingCursor + 1) % this._landingRings.length;
    const baseY = this.terrain ? this.terrain.getHeight(x, z) : y;
    let nx = 0;
    let ny = 1;
    let nz = 0;
    if (this.terrain) {
      const span = 0.45;
      const hXp = this.terrain.getHeight(x + span, z);
      const hXm = this.terrain.getHeight(x - span, z);
      const hZp = this.terrain.getHeight(x, z + span);
      const hZm = this.terrain.getHeight(x, z - span);
      const dHx = clamp((hXp - hXm) / (span * 2), -0.85, 0.85);
      const dHz = clamp((hZp - hZm) / (span * 2), -0.85, 0.85);
      this._ringNormal.set(-dHx, 1, -dHz).normalize();
      nx = this._ringNormal.x;
      ny = this._ringNormal.y;
      nz = this._ringNormal.z;
      slot.mesh.quaternion.setFromUnitVectors(this._ringUp, this._ringNormal);
    } else {
      slot.mesh.quaternion.identity();
    }
    slot.mesh.position.set(x + nx * 0.07, baseY + ny * 0.07, z + nz * 0.07);
    slot.mesh.scale.setScalar(0.35);
    slot.mat.color.setHex(tintHex);
    slot.mat.opacity = 0.62;
    slot.mesh.visible = true;
    slot.active = true;
    slot.age = 0;
    slot.life = 0.46;
    slot.maxScale = maxScale;
  }

  _updateLandingRings(dt) {
    if (!this._landingRings) return;
    for (let i = 0; i < this._landingRings.length; i++) {
      const r = this._landingRings[i];
      if (!r.active) continue;
      r.age += dt;
      if (r.age >= r.life) {
        r.active = false;
        r.mesh.visible = false;
        r.mat.opacity = 0;
        continue;
      }
      const u = r.age / r.life;
      const easeOut = 1 - (1 - u) * (1 - u);
      const s = 0.35 + (r.maxScale - 0.35) * easeOut;
      r.mesh.scale.setScalar(s);
      r.mat.opacity = 0.62 * (1 - u);
    }
  }

  _initParticles() {
    const geo = new THREE.SphereGeometry(0.28, 10, 8);
    const mat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
    });
    // Fade each puff toward its silhouette and thin it as it grows so overlapping puffs read as one plume
    mat.onBeforeCompile = (shader) => {
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vPuffNormal;\nvarying vec3 vPuffView;\nvarying float vPuffThin;')
        .replace('#include <project_vertex>', `#include <project_vertex>
          vPuffNormal = normalMatrix * mat3(instanceMatrix) * normal;
          vPuffView = -mvPosition.xyz;
          vPuffThin = 1.0 / (1.0 + 0.9 * max(length(instanceMatrix[0].xyz) - 0.5, 0.0));`);
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vPuffNormal;\nvarying vec3 vPuffView;\nvarying float vPuffThin;')
        .replace('#include <color_fragment>', `#include <color_fragment>
          float puffFacing = max(dot(normalize(vPuffNormal), normalize(vPuffView)), 0.0);
          diffuseColor.a *= smoothstep(0.1, 1.0, puffFacing) * vPuffThin;`);
    };
    mat.customProgramCacheKey = () => 'cornell-soft-puff';
    const mesh = new THREE.InstancedMesh(geo, mat, PARTICLE_MAX);
    mesh.frustumCulled = false;
    mesh.castShadow = false;
    mesh.receiveShadow = false;
    mesh.count = 0;

    // Seed instanceColor buffer once so setColorAt never lazily allocates during gameplay
    this._pColor.setRGB(1, 1, 1);
    for (let i = 0; i < PARTICLE_MAX; i++) {
      mesh.setColorAt(i, this._pColor);
    }
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;

    this.scene.add(mesh);

    this._particles = {
      mesh,
      activeCount: 0,
      recycleCursor: 0,
      px: new Float32Array(PARTICLE_MAX),
      py: new Float32Array(PARTICLE_MAX),
      pz: new Float32Array(PARTICLE_MAX),
      vx: new Float32Array(PARTICLE_MAX),
      vy: new Float32Array(PARTICLE_MAX),
      vz: new Float32Array(PARTICLE_MAX),
      grav: new Float32Array(PARTICLE_MAX),
      age: new Float32Array(PARTICLE_MAX),
      life: new Float32Array(PARTICLE_MAX),
      baseScale: new Float32Array(PARTICLE_MAX),
      growRate: new Float32Array(PARTICLE_MAX),
      r0: new Float32Array(PARTICLE_MAX),
      g0: new Float32Array(PARTICLE_MAX),
      b0: new Float32Array(PARTICLE_MAX),
      r1: new Float32Array(PARTICLE_MAX),
      g1: new Float32Array(PARTICLE_MAX),
      b1: new Float32Array(PARTICLE_MAX),
    };
  }

  _spawnParticle(x, y, z, vx, vy, vz, life, baseScale, growRate, r0, g0, b0, r1, g1, b1, grav = 0) {
    const p = this._particles;
    let idx = p.activeCount;
    if (idx >= PARTICLE_MAX) {
      idx = p.recycleCursor;
      p.recycleCursor = (idx + 1) % PARTICLE_MAX;
    } else {
      p.activeCount = idx + 1;
    }
    p.px[idx] = x;
    p.py[idx] = y;
    p.pz[idx] = z;
    p.vx[idx] = vx;
    p.vy[idx] = vy;
    p.vz[idx] = vz;
    p.grav[idx] = grav;
    p.age[idx] = 0;
    p.life[idx] = life;
    p.baseScale[idx] = baseScale;
    p.growRate[idx] = growRate;
    p.r0[idx] = r0;
    p.g0[idx] = g0;
    p.b0[idx] = b0;
    p.r1[idx] = r1;
    p.g1[idx] = g1;
    p.b1[idx] = b1;
  }

  _spawnDualExhaust(localX, localY, localZ, backSpeed, downSpeed, boost) {
    this._exEuler.set(this._pitch, this.yaw, this._roll, 'YXZ');

    // Transform local exhaust velocity vector (+Z rear, +Y downSpeed) by actual player pitch/roll/yaw
    this._exDir.set(0, downSpeed, backSpeed).applyEuler(this._exEuler);
    const baseVx = this._exDir.x;
    const baseVy = this._exDir.y;
    const baseVz = this._exDir.z;

    for (let s = -1; s <= 1; s += 2) {
      this._exLocal.set(s * localX, localY, localZ).applyEuler(this._exEuler);
      const wx = this.pos.x + this._exLocal.x;
      const wy = this.pos.y + this._exLocal.y;
      const wz = this.pos.z + this._exLocal.z;

      const toggle = this._exhaustToggle++;
      const isEmber = ((toggle & 1) === 0);
      const jitterX = (Math.random() - 0.5) * (boost ? 0.55 : 0.9);
      const jitterZ = (Math.random() - 0.5) * (boost ? 0.55 : 0.9);

      if (boost && isEmber) {
        // Bright Cornell Carnelian-and-gold plasma boost core (#fff6cc -> #e82c2a)
        this._spawnParticle(
          wx + (Math.random() - 0.5) * 0.05,
          wy + (Math.random() - 0.5) * 0.05,
          wz + (Math.random() - 0.5) * 0.05,
          baseVx * 1.35 + jitterX,
          baseVy * 1.35 - Math.random() * 1.1,
          baseVz * 1.35 + jitterZ,
          0.22 + Math.random() * 0.11,
          0.44,
          -0.75,
          1.0, 0.965, 0.80,
          0.91, 0.173, 0.165
        );
      } else if (isEmber) {
        // Hot glowing ember (#fff2b2 -> #ff3b30)
        this._spawnParticle(
          wx + (Math.random() - 0.5) * 0.08,
          wy + (Math.random() - 0.5) * 0.06,
          wz + (Math.random() - 0.5) * 0.08,
          baseVx * 1.15 + jitterX,
          baseVy * 1.0 - Math.random() * 1.4,
          baseVz * 1.15 + jitterZ,
          0.26 + Math.random() * 0.14,
          0.34,
          -0.55,
          1.0, 0.95, 0.70,
          1.0, 0.23, 0.19
        );
      } else if (boost) {
        // Tighter high-speed Carnelian plasma trail
        this._spawnParticle(
          wx + (Math.random() - 0.5) * 0.09,
          wy + (Math.random() - 0.5) * 0.06,
          wz + (Math.random() - 0.5) * 0.09,
          baseVx * 0.95 + jitterX,
          baseVy * 0.85 - Math.random() * 0.9,
          baseVz * 0.95 + jitterZ,
          0.36 + Math.random() * 0.16,
          0.38,
          1.45,
          0.96, 0.42, 0.24,
          0.86, 0.85, 0.88
        );
      } else {
        // Expanding billowy exhaust smoke (#f0b27a -> #d8dde6)
        this._spawnParticle(
          wx + (Math.random() - 0.5) * 0.14,
          wy + (Math.random() - 0.5) * 0.08,
          wz + (Math.random() - 0.5) * 0.14,
          baseVx * 0.75 + jitterX * 1.2,
          baseVy * 0.75 - Math.random() * 1.2,
          baseVz * 0.75 + jitterZ * 1.2,
          0.48 + Math.random() * 0.22,
          0.42,
          1.7,
          0.94, 0.70, 0.48,
          0.85, 0.87, 0.90
        );
      }
    }
  }

  // Reads the weather fields directly because getState() allocates a snapshot object per call
  _surfaceCondition() {
    const w = typeof window !== 'undefined' ? window.__CORNELL__?.weather : null;
    if (!w) return 'autumn';
    if (w.weather === 'rain') return 'rain';
    if (w.weather === 'winter' || w.season === 'winter') return 'snow';
    return w.season === 'spring' ? 'spring' : 'autumn';
  }

  _footSurface(x, z) {
    const cond = this._surfaceCondition();
    if (cond === 'rain') return 'rain';
    if (cond === 'snow') return 'snow';
    const ground = this.audio?.classifySurface?.(x, z) || 'grass';
    if (ground === 'snow') return 'snow';
    if (ground === 'bluestone' || ground === 'bridge') return 'path';
    if (ground === 'road') return 'road';
    return 'grass';
  }

  _spawnTintedParticle(tintKey, x, y, z, vx, vy, vz, life, baseScale, growRate, grav = 0) {
    const c = (DUST_TINTS[tintKey] || DUST_TINTS.autumn).rgb;
    // Particles are unlit, so dim them at night to keep dust from glowing
    const night = typeof window !== 'undefined' && window.__CORNELL__?.weather?.timePreset === 'night';
    const k = night ? 0.5 : 1;
    this._spawnParticle(
      x, y, z, vx, vy, vz, life, baseScale, growRate,
      c[0] * k, c[1] * k, c[2] * k, c[3] * k, c[4] * k, c[5] * k,
      grav
    );
  }

  // side: -1 left sneaker, +1 right sneaker
  _spawnFootDust(side, intensity, isBrake, isSprint = false) {
    const dir = this.speed < 0 ? -1 : 1;
    const absSpd = Math.abs(this.speed);
    this._exEuler.set(this._pitch, this.yaw, this._roll, 'YXZ');
    // Strides kick dust behind the heel; skids plough it ahead of the toes
    this._exLocal.set(side * 0.16, 0, dir * (isBrake ? -0.24 : 0.12)).applyEuler(this._exEuler);
    this._exDir.set(
      side * (isBrake ? 0.9 : 0.35),
      0,
      dir * (isBrake ? -(1.4 + absSpd * 0.16) : 0.7 + absSpd * 0.06)
    ).applyEuler(this._exEuler);

    const x = this.pos.x + this._exLocal.x;
    const z = this.pos.z + this._exLocal.z;
    const y = this.terrain.getHeight(x, z) + 0.05;
    const tint = this._footSurface(x, z);

    if (tint === 'rain') {
      const ground = this.audio?.classifySurface?.(x, z) || 'grass';
      const isHard = ground === 'bluestone' || ground === 'road' || ground === 'bridge';
      const dropCount = isHard
        ? ((isSprint || isBrake) ? (5 + Math.floor(Math.random() * 3)) : 3)
        : ((isSprint || isBrake) ? (3 + Math.floor(Math.random() * 2)) : 2);
      const arcMin = isHard ? 1.85 : 1.15;
      const arcSpan = isHard ? 1.15 : 0.75;
      const beadScale = isHard ? 0.036 : 0.028;
      for (let i = 0; i < dropCount; i++) {
        this._spawnTintedParticle(
          isHard ? 'rainMist' : 'rain',
          x + (Math.random() - 0.5) * 0.12,
          y + Math.random() * 0.04,
          z + (Math.random() - 0.5) * 0.12,
          this._exDir.x * (0.55 + Math.random() * 0.65) + (Math.random() - 0.5) * (isHard ? 1.05 : 0.75),
          arcMin + Math.random() * arcSpan,
          this._exDir.z * (0.55 + Math.random() * 0.65) + (Math.random() - 0.5) * (isHard ? 1.05 : 0.75),
          (isHard ? 0.27 : 0.22) + Math.random() * 0.11,
          beadScale + Math.random() * 0.022,
          0.01,
          isHard ? 12.2 : 10.8
        );
      }
      if (isHard) {
        const mistCount = (isSprint || isBrake) ? 2 : 1;
        for (let i = 0; i < mistCount; i++) {
          this._spawnTintedParticle(
            'rainMist',
            x + (Math.random() - 0.5) * 0.14,
            y + 0.03 + Math.random() * 0.03,
            z + (Math.random() - 0.5) * 0.14,
            this._exDir.x * (0.28 + Math.random() * 0.30) + (Math.random() - 0.5) * 0.38,
            0.32 + Math.random() * 0.24,
            this._exDir.z * (0.28 + Math.random() * 0.30) + (Math.random() - 0.5) * 0.38,
            0.34 + Math.random() * 0.14,
            0.14 * (0.75 + intensity * 0.4),
            0.92 * (0.75 + intensity * 0.35),
            1.2
          );
        }
      }
      return;
    }

    if (tint === 'snow') {
      const puffCount = isBrake ? 4 : (isSprint ? 3 : (1 + (Math.random() < 0.5 ? 1 : 0)));
      for (let i = 0; i < puffCount; i++) {
        const layerScale = (i & 1) === 0 ? 1.08 : 0.74;
        this._spawnTintedParticle(
          'snow',
          x + (Math.random() - 0.5) * 0.15,
          y + Math.random() * 0.05,
          z + (Math.random() - 0.5) * 0.15,
          this._exDir.x * (0.32 + Math.random() * 0.42) + (Math.random() - 0.5) * 0.44,
          (0.75 + Math.random() * 0.55) * (0.65 + intensity * 0.45),
          this._exDir.z * (0.32 + Math.random() * 0.42) + (Math.random() - 0.5) * 0.44,
          0.44 + Math.random() * 0.18,
          0.19 * layerScale * (0.75 + intensity * 0.45),
          1.05 * layerScale * (0.7 + intensity * 0.4),
          0.45
        );
      }
      if (isSprint || isBrake) {
        const clodCount = isBrake ? 3 : 2;
        for (let i = 0; i < clodCount; i++) {
          this._spawnTintedParticle(
            'snow',
            x + (Math.random() - 0.5) * 0.13,
            y + 0.03 + Math.random() * 0.03,
            z + (Math.random() - 0.5) * 0.13,
            this._exDir.x * (0.55 + Math.random() * 0.65) + (Math.random() - 0.5) * 0.85,
            1.55 + Math.random() * 0.9,
            this._exDir.z * (0.55 + Math.random() * 0.65) + (Math.random() - 0.5) * 0.85,
            0.34 + Math.random() * 0.12,
            0.052 + Math.random() * 0.028,
            0.015,
            10.8
          );
        }
      }
      return;
    }

    const rawCount = isBrake ? 5 : (isSprint ? (2 + (intensity > 0.75 ? 1 : 0)) : (1 + (Math.random() < 0.5 ? 1 : 0)));
    const count = tint === 'grass' ? Math.max(1, Math.round(rawCount * 0.5)) : rawCount;
    const lift = tint === 'path' ? 0.62 : 0.7;
    const life = 0.36;
    const size = isSprint || isBrake ? 0.17 : 0.13;
    const grow = isSprint || isBrake ? 0.95 : 0.65;
    for (let i = 0; i < count; i++) {
      this._spawnTintedParticle(
        tint,
        x + (Math.random() - 0.5) * 0.12,
        y + Math.random() * 0.05,
        z + (Math.random() - 0.5) * 0.12,
        this._exDir.x * (0.6 + Math.random() * 0.7) + (Math.random() - 0.5) * 0.5,
        lift * intensity * (0.6 + Math.random() * 0.7),
        this._exDir.z * (0.6 + Math.random() * 0.7) + (Math.random() - 0.5) * 0.5,
        life * (0.85 + Math.random() * 0.4),
        size * (0.7 + intensity * 0.5),
        grow * (0.7 + intensity * 0.5)
      );
    }

    if (this._surfaceCondition() === 'autumn' && (tint === 'grass' || tint === 'path')) {
      const leafCount = isBrake ? 4 : (isSprint ? 3 : 2);
      for (let i = 0; i < leafCount; i++) {
        const leafKey = LEAF_TINT_KEYS[(Math.random() * LEAF_TINT_KEYS.length) | 0];
        const flutterX = (Math.random() - 0.5) * 1.15;
        const flutterZ = (Math.random() - 0.5) * 1.15;
        this._spawnTintedParticle(
          leafKey,
          x + (Math.random() - 0.5) * 0.16,
          y + 0.03 + Math.random() * 0.05,
          z + (Math.random() - 0.5) * 0.16,
          this._exDir.x * (0.45 + Math.random() * 0.5) + flutterX,
          0.95 + Math.random() * 0.75 * (0.7 + intensity * 0.45),
          this._exDir.z * (0.45 + Math.random() * 0.5) + flutterZ,
          0.52 + Math.random() * 0.24,
          0.048 + Math.random() * 0.026,
          0.015,
          3.0 + Math.random() * 1.4
        );
      }
    }
  }

  // Radial landing puffs from both contact sides, scaled by impact and carried along the travel direction
  _spawnLandingDust(impact) {
    const tint = this._footSurface(this.pos.x, this.pos.z);
    const power = clamp((impact - 3) / 15, 0, 1);
    const rawCount = 6 + Math.round(power * 8);
    const count = tint === 'grass' ? Math.max(3, Math.round(rawCount * 0.5)) : rawCount;
    const spd = 1.5 + power * 3.0;
    const half = this.mode === 'car' || this.mode === 'tcat' ? 0.9 : 0.16;
    const rightX = Math.cos(this.yaw);
    const rightZ = -Math.sin(this.yaw);
    if (tint === 'rain') {
      const ground = this.audio?.classifySurface?.(this.pos.x, this.pos.z) || 'grass';
      const isHard = ground === 'bluestone' || ground === 'road' || ground === 'bridge';
      const dropCount = isHard ? (6 + Math.round(power * 6)) : (4 + Math.round(power * 4));
      for (let i = 0; i < dropCount; i++) {
        const side = (i & 1) === 0 ? -1 : 1;
        const ang = (i / dropCount) * Math.PI * 2 + Math.random() * 0.45;
        const cx = Math.cos(ang);
        const cz = Math.sin(ang);
        const k = ((isHard ? 1.35 : 0.95) + power * (isHard ? 2.4 : 1.7)) * (0.7 + Math.random() * 0.5);
        this._spawnTintedParticle(
          isHard ? 'rainMist' : 'rain',
          this.pos.x + rightX * side * half + cx * 0.14,
          this.pos.y + 0.06 + Math.random() * 0.05,
          this.pos.z + rightZ * side * half + cz * 0.14,
          cx * k + this.vel.x * 0.2,
          (isHard ? 1.9 : 1.25) + power * (isHard ? 1.25 : 0.85) + Math.random() * 0.7,
          cz * k + this.vel.z * 0.2,
          (isHard ? 0.29 : 0.24) + power * 0.12 + Math.random() * 0.08,
          (isHard ? 0.038 : 0.030) + Math.random() * 0.022,
          0.01,
          isHard ? 12.2 : 10.8
        );
      }
      if (isHard) {
        const mistCount = 2 + Math.round(power * 2);
        for (let i = 0; i < mistCount; i++) {
          const side = (i & 1) === 0 ? -1 : 1;
          const ang = (i / mistCount) * Math.PI * 2 + Math.random() * 0.5;
          const cx = Math.cos(ang);
          const cz = Math.sin(ang);
          const k = (0.7 + power * 1.1) * (0.7 + Math.random() * 0.4);
          this._spawnTintedParticle(
            'rainMist',
            this.pos.x + rightX * side * half + cx * 0.14,
            this.pos.y + 0.05 + Math.random() * 0.04,
            this.pos.z + rightZ * side * half + cz * 0.14,
            cx * k + this.vel.x * 0.16,
            0.34 + power * 0.32 + Math.random() * 0.2,
            cz * k + this.vel.z * 0.16,
            0.36 + power * 0.14 + Math.random() * 0.1,
            0.16 + power * 0.10,
            1.05 + power * 0.45,
            1.2
          );
        }
      }
      return;
    }
    const isSnow = tint === 'snow';
    for (let i = 0; i < count; i++) {
      const side = (i & 1) === 0 ? -1 : 1;
      const ang = (i / count) * Math.PI * 2 + Math.random() * 0.4;
      const cx = Math.cos(ang);
      const cz = Math.sin(ang);
      const k = spd * (isSnow ? (0.42 + Math.random() * 0.28) : (0.7 + Math.random() * 0.5));
      const snowLayer = isSnow ? ((i & 1) === 0 ? 1.12 : 0.72) : 1;
      this._spawnTintedParticle(
        tint,
        this.pos.x + rightX * side * half + cx * 0.14,
        this.pos.y + 0.07 + Math.random() * 0.06,
        this.pos.z + rightZ * side * half + cz * 0.14,
        cx * k + this.vel.x * 0.22,
        (isSnow ? 0.52 : 0.45) + power * 0.9 + Math.random() * 0.5,
        cz * k + this.vel.z * 0.22,
        (isSnow ? 0.44 : 0.34) + power * 0.16 + Math.random() * 0.14,
        ((isSnow ? 0.21 : 0.18) + power * 0.13) * snowLayer,
        ((isSnow ? 1.12 : 1.0) + power * 0.6) * snowLayer,
        isSnow ? 0.45 : 0
      );
    }
    if (isSnow) {
      const clodCount = 3 + Math.round(power * 3);
      for (let i = 0; i < clodCount; i++) {
        const side = (i & 1) === 0 ? -1 : 1;
        const ang = (i / clodCount) * Math.PI * 2 + Math.random() * 0.5;
        const cx = Math.cos(ang);
        const cz = Math.sin(ang);
        const k = (1.1 + power * 1.9) * (0.7 + Math.random() * 0.5);
        this._spawnTintedParticle(
          'snow',
          this.pos.x + rightX * side * half + cx * 0.12,
          this.pos.y + 0.06 + Math.random() * 0.04,
          this.pos.z + rightZ * side * half + cz * 0.12,
          cx * k + this.vel.x * 0.2,
          1.55 + power * 1.1 + Math.random() * 0.7,
          cz * k + this.vel.z * 0.2,
          0.34 + power * 0.12 + Math.random() * 0.08,
          0.052 + Math.random() * 0.028,
          0.015,
          10.8
        );
      }
    } else if (this._surfaceCondition() === 'autumn' && (tint === 'grass' || tint === 'path')) {
      const leafCount = 3 + Math.round(power * 3);
      for (let i = 0; i < leafCount; i++) {
        const leafKey = LEAF_TINT_KEYS[(Math.random() * LEAF_TINT_KEYS.length) | 0];
        const side = (i & 1) === 0 ? -1 : 1;
        const ang = (i / leafCount) * Math.PI * 2 + Math.random() * 0.55;
        const cx = Math.cos(ang);
        const cz = Math.sin(ang);
        const k = (0.95 + power * 1.6) * (0.7 + Math.random() * 0.5);
        this._spawnTintedParticle(
          leafKey,
          this.pos.x + rightX * side * half + cx * 0.15,
          this.pos.y + 0.06 + Math.random() * 0.05,
          this.pos.z + rightZ * side * half + cz * 0.15,
          cx * k + this.vel.x * 0.18 + (Math.random() - 0.5) * 0.9,
          1.0 + power * 0.9 + Math.random() * 0.65,
          cz * k + this.vel.z * 0.18 + (Math.random() - 0.5) * 0.9,
          0.54 + power * 0.18 + Math.random() * 0.2,
          0.050 + Math.random() * 0.026,
          0.015,
          3.0 + Math.random() * 1.4
        );
      }
    }
  }

  // Emits from each rear wheel's contact patch: tire smoke on skid, surface-tinted dust on hard brake/corner, weather spray when rolling
  _spawnRearTireFx(intensity, isSkid, isDust = false) {
    const m = this.models[this.mode];
    if (!m || !m.wheels) return;
    const surface = this._surfaceCondition();
    const wet = surface === 'rain';
    const snow = surface === 'snow';
    const tint = wet || snow ? surface : 'smoke';
    const dir = this.speed < 0 ? -1 : 1;
    const absSpd = Math.abs(this.speed);
    const radius = WHEEL_RADIUS[this.mode] || 0.4;
    const perWheel = isDust ? (intensity > 0.62 ? 2 : 1) : 2;
    const interval = isDust ? TIRE_DUST_INTERVAL : TIRE_FX_INTERVAL;
    // Scatter puffs over the ground covered since the last burst so fast trails stay continuous
    const trailX = Math.sin(this.yaw) * this.speed * interval;
    const trailZ = Math.cos(this.yaw) * this.speed * interval;

    this._exEuler.set(this._pitch, this.yaw, this._roll, 'YXZ');
    for (let w = m.wheels.length >> 1; w < m.wheels.length; w++) {
      const wp = m.wheels[w].position;
      const wheelSide = Math.sign(wp.x);
      this._exLocal.set(wp.x, isDust ? 0.06 : 0.08, wp.z + dir * radius * 0.7).applyEuler(this._exEuler);
      const x = this.pos.x + this._exLocal.x;
      const y = this.pos.y + this._exLocal.y;
      const z = this.pos.z + this._exLocal.z;
      const wheelTint = isDust ? this._footSurface(x, z) : tint;
      for (let i = 0; i < perWheel; i++) {
        const back = (i + Math.random()) / perWheel;
        const out = wheelSide !== 0
          ? wheelSide
          : (Math.abs(this._yawVel) > 0.25 ? -Math.sign(this._yawVel) : (i % 2 === 0 ? 1 : -1) * 0.45);
        if (isDust) {
          this._exDir.set(
            out * (0.55 + intensity * 0.55) + (Math.random() - 0.5) * 0.65,
            (0.42 + intensity * 0.42) * (0.75 + Math.random() * 0.5),
            -this.speed * 0.14 - dir * (0.35 + intensity * 0.45)
          ).applyEuler(this._exEuler);
          this._spawnTintedParticle(
            wheelTint,
            x + trailX * back + (Math.random() - 0.5) * 0.12,
            y + Math.random() * 0.04,
            z + trailZ * back + (Math.random() - 0.5) * 0.12,
            this._exDir.x,
            this._exDir.y,
            this._exDir.z,
            (0.36 + intensity * 0.18) * (0.85 + Math.random() * 0.3),
            (0.30 + intensity * 0.22) * (0.8 + Math.random() * 0.35),
            (2.0 + intensity * 1.4) * (0.8 + Math.random() * 0.35)
          );
        } else {
          this._exDir.set(
            out * (isSkid ? 0.8 : 0.45) + (Math.random() - 0.5) * 0.9,
            (isSkid ? 0.7 : 1.1 + absSpd * 0.025) * (0.7 + Math.random() * 0.6),
            -this.speed * (isSkid ? 0.16 : 0.24)
          ).applyEuler(this._exEuler);
          this._spawnTintedParticle(
            wheelTint,
            x + trailX * back + (Math.random() - 0.5) * 0.14,
            y + Math.random() * 0.06,
            z + trailZ * back + (Math.random() - 0.5) * 0.14,
            this._exDir.x,
            this._exDir.y,
            this._exDir.z,
            (isSkid ? 0.55 : (wet ? 0.30 : 0.44)) * (0.8 + Math.random() * 0.4),
            (isSkid ? 0.75 : 0.55) * (0.7 + intensity * 0.5),
            (isSkid ? 4.6 : 4.0) * (0.6 + intensity * 0.5)
          );
        }
      }
    }
  }

  _spawnDustBurst(x, y, z, count = 7, radialSpeed = 2.4) {
    const tint = this._footSurface(x, z);
    if (tint === 'rain') {
      const dropCount = Math.max(4, Math.min(6, count));
      for (let i = 0; i < dropCount; i++) {
        const ang = (i / dropCount) * Math.PI * 2 + Math.random() * 0.5;
        const spd = radialSpeed * (0.55 + Math.random() * 0.5);
        this._spawnTintedParticle(
          'rain',
          x + Math.cos(ang) * 0.2,
          y + 0.08 + Math.random() * 0.06,
          z + Math.sin(ang) * 0.2,
          Math.cos(ang) * spd,
          1.6 + Math.random() * 1.0,
          Math.sin(ang) * spd,
          0.26 + Math.random() * 0.12,
          0.036 + Math.random() * 0.024,
          0.01,
          11.2
        );
      }
      return;
    }
    const n = tint === 'grass' ? Math.max(2, Math.round(count * 0.5)) : count;
    const isSnow = tint === 'snow';
    for (let i = 0; i < n; i++) {
      const ang = (i / n) * Math.PI * 2 + Math.random() * 0.5;
      const spd = radialSpeed * (isSnow ? 0.55 : 0.65 + Math.random() * 0.55);
      this._spawnTintedParticle(
        tint,
        x + Math.cos(ang) * 0.22,
        y + 0.12 + Math.random() * 0.1,
        z + Math.sin(ang) * 0.22,
        Math.cos(ang) * spd,
        (isSnow ? 0.75 : 0.9) + Math.random() * 1.1,
        Math.sin(ang) * spd,
        (isSnow ? 0.46 : 0.38) + Math.random() * 0.18,
        isSnow ? 0.38 : 0.34,
        isSnow ? 1.45 : 1.35
      );
    }
  }

  _updateParticles(dt) {
    const p = this._particles;
    const mesh = p.mesh;
    const dummy = this._pDummy;
    const color = this._pColor;

    let i = 0;
    while (i < p.activeCount) {
      const nextAge = p.age[i] + dt;
      const life = p.life[i];
      if (nextAge >= life) {
        const last = p.activeCount - 1;
        if (i !== last) {
          p.px[i] = p.px[last];
          p.py[i] = p.py[last];
          p.pz[i] = p.pz[last];
          p.vx[i] = p.vx[last];
          p.vy[i] = p.vy[last];
          p.vz[i] = p.vz[last];
          p.grav[i] = p.grav[last];
          p.age[i] = p.age[last];
          p.life[i] = p.life[last];
          p.baseScale[i] = p.baseScale[last];
          p.growRate[i] = p.growRate[last];
          p.r0[i] = p.r0[last];
          p.g0[i] = p.g0[last];
          p.b0[i] = p.b0[last];
          p.r1[i] = p.r1[last];
          p.g1[i] = p.g1[last];
          p.b1[i] = p.b1[last];
        }
        p.activeCount = last;
        continue;
      }

      p.age[i] = nextAge;
      const drag = Math.max(0, 1 - dt * 1.4);
      p.vx[i] *= drag;
      p.vz[i] *= drag;
      if (p.grav[i] !== 0) {
        p.vy[i] -= p.grav[i] * dt;
      }
      p.px[i] += p.vx[i] * dt;
      p.py[i] += p.vy[i] * dt;
      p.pz[i] += p.vz[i] * dt;

      const u = nextAge / life;
      // Smooth fade-out taper in final 30% of lifetime
      const fade = u > 0.7 ? Math.max(0, (1 - u) / 0.3) : 1;
      const s = Math.max(0.02, (p.baseScale[i] + p.growRate[i] * nextAge) * fade);

      dummy.position.set(p.px[i], p.py[i], p.pz[i]);
      dummy.scale.setScalar(s);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);

      color.setRGB(
        p.r0[i] + (p.r1[i] - p.r0[i]) * u,
        p.g0[i] + (p.g1[i] - p.g0[i]) * u,
        p.b0[i] + (p.b1[i] - p.b0[i]) * u
      );
      mesh.setColorAt(i, color);
      i++;
    }

    mesh.count = p.activeCount;
    if (p.activeCount > 0) {
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    }
  }

  _initContrails() {
    const geo = new THREE.CylinderGeometry(0.016, 0.036, 1.0, 6, 1, false);
    geo.rotateX(Math.PI / 2);
    const mat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
    });
    mat.onBeforeCompile = (shader) => {
      shader.vertexShader = shader.vertexShader
        .replace('#include <common>', '#include <common>\nvarying float vContrailEnd;')
        .replace('#include <begin_vertex>', `#include <begin_vertex>
          vContrailEnd = 1.0 - smoothstep(0.22, 0.5, abs(position.z));`);
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <common>', '#include <common>\nvarying float vContrailEnd;')
        .replace('#include <color_fragment>', `#include <color_fragment>
          diffuseColor.a *= vContrailEnd;`);
    };
    mat.customProgramCacheKey = () => 'cornell-jetpack-contrail';

    const mesh = new THREE.InstancedMesh(geo, mat, CONTRAIL_MAX);
    mesh.frustumCulled = false;
    mesh.castShadow = false;
    mesh.receiveShadow = false;
    mesh.count = 0;

    this._pColor.setRGB(0.86, 0.93, 1.0);
    for (let i = 0; i < CONTRAIL_MAX; i++) {
      mesh.setColorAt(i, this._pColor);
    }
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    this.scene.add(mesh);

    this._contrails = {
      mesh,
      activeCount: 0,
      recycleCursor: 0,
      px: new Float32Array(CONTRAIL_MAX),
      py: new Float32Array(CONTRAIL_MAX),
      pz: new Float32Array(CONTRAIL_MAX),
      vx: new Float32Array(CONTRAIL_MAX),
      vy: new Float32Array(CONTRAIL_MAX),
      vz: new Float32Array(CONTRAIL_MAX),
      dx: new Float32Array(CONTRAIL_MAX),
      dy: new Float32Array(CONTRAIL_MAX),
      dz: new Float32Array(CONTRAIL_MAX),
      age: new Float32Array(CONTRAIL_MAX),
      life: new Float32Array(CONTRAIL_MAX),
      baseLen: new Float32Array(CONTRAIL_MAX),
      r: new Float32Array(CONTRAIL_MAX),
      g: new Float32Array(CONTRAIL_MAX),
      b: new Float32Array(CONTRAIL_MAX),
    };
  }

  _spawnContrailPair(airspeed3D) {
    const c = this._contrails;
    if (!c) return;
    const invSpd = airspeed3D > 0.01 ? 1 / airspeed3D : 0;
    const dirX = this.vel.x * invSpd;
    const dirY = this.vy * invSpd;
    const dirZ = this.vel.z * invSpd;
    const night = typeof window !== 'undefined' && window.__CORNELL__?.weather?.timePreset === 'night';
    const k = night ? 0.5 : 1;
    const r = 0.86 * k;
    const g = 0.93 * k;
    const b = 1.0 * k;
    const wispLen = clamp(0.9 + airspeed3D * 0.025, 1.0, 2.5);

    this._exEuler.set(this._pitch, this.yaw, this._roll, 'YXZ');
    for (let s = -1; s <= 1; s += 2) {
      this._exLocal.set(s * 0.44, 1.22, 0.14).applyEuler(this._exEuler);
      let idx = c.activeCount;
      if (idx >= CONTRAIL_MAX) {
        idx = c.recycleCursor;
        c.recycleCursor = (idx + 1) % CONTRAIL_MAX;
      } else {
        c.activeCount = idx + 1;
      }
      c.px[idx] = this.pos.x + this._exLocal.x;
      c.py[idx] = this.pos.y + this._exLocal.y;
      c.pz[idx] = this.pos.z + this._exLocal.z;
      c.vx[idx] = -dirX * 1.4 + (Math.random() - 0.5) * 0.25;
      c.vy[idx] = -dirY * 1.4 + (Math.random() - 0.5) * 0.2;
      c.vz[idx] = -dirZ * 1.4 + (Math.random() - 0.5) * 0.25;
      c.dx[idx] = dirX;
      c.dy[idx] = dirY;
      c.dz[idx] = dirZ;
      c.age[idx] = 0;
      c.life[idx] = 0.82 + Math.random() * 0.16;
      c.baseLen[idx] = wispLen;
      c.r[idx] = r;
      c.g[idx] = g;
      c.b[idx] = b;
    }
  }

  _updateContrails(dt) {
    const c = this._contrails;
    if (!c) return;
    const mesh = c.mesh;
    const dummy = this._pDummy;
    const color = this._pColor;

    let i = 0;
    while (i < c.activeCount) {
      const nextAge = c.age[i] + dt;
      const life = c.life[i];
      if (nextAge >= life) {
        const last = c.activeCount - 1;
        if (i !== last) {
          c.px[i] = c.px[last];
          c.py[i] = c.py[last];
          c.pz[i] = c.pz[last];
          c.vx[i] = c.vx[last];
          c.vy[i] = c.vy[last];
          c.vz[i] = c.vz[last];
          c.dx[i] = c.dx[last];
          c.dy[i] = c.dy[last];
          c.dz[i] = c.dz[last];
          c.age[i] = c.age[last];
          c.life[i] = c.life[last];
          c.baseLen[i] = c.baseLen[last];
          c.r[i] = c.r[last];
          c.g[i] = c.g[last];
          c.b[i] = c.b[last];
        }
        c.activeCount = last;
        continue;
      }

      c.age[i] = nextAge;
      const drag = Math.max(0, 1 - dt * 2.2);
      c.vx[i] *= drag;
      c.vy[i] *= drag;
      c.vz[i] *= drag;
      c.px[i] += c.vx[i] * dt;
      c.py[i] += c.vy[i] * dt;
      c.pz[i] += c.vz[i] * dt;

      const u = nextAge / life;
      const fade = 1 - u;
      const widthScale = (0.8 + u * 1.4) * Math.max(0.05, fade);
      const lenScale = c.baseLen[i] * (0.85 + u * 0.45) * Math.max(0.05, fade);

      this._exDir.set(c.dx[i], c.dy[i], c.dz[i]);
      if (this._exDir.lengthSq() > 0.0001) {
        this._exDir.normalize();
        this._cQuat.setFromUnitVectors(this._cAxisZ, this._exDir);
      } else {
        this._cQuat.identity();
      }
      dummy.position.set(c.px[i], c.py[i], c.pz[i]);
      dummy.quaternion.copy(this._cQuat);
      dummy.scale.set(widthScale, widthScale, lenScale);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);

      color.setRGB(c.r[i], c.g[i], c.b[i]);
      mesh.setColorAt(i, color);
      i++;
    }

    dummy.quaternion.identity();
    mesh.count = c.activeCount;
    if (c.activeCount > 0) {
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    }
  }

  _sampleTerrainSlope(x, z, yaw, halfSpan) {
    const fwdX = -Math.sin(yaw);
    const fwdZ = -Math.cos(yaw);
    const rightX = Math.cos(yaw);
    const rightZ = -Math.sin(yaw);

    const hF = this.terrain.getHeight(x + fwdX * halfSpan, z + fwdZ * halfSpan);
    const hB = this.terrain.getHeight(x - fwdX * halfSpan, z - fwdZ * halfSpan);
    const hR = this.terrain.getHeight(x + rightX * halfSpan, z + rightZ * halfSpan);
    const hL = this.terrain.getHeight(x - rightX * halfSpan, z - rightZ * halfSpan);

    const span2 = halfSpan * 2;
    this._slope.fwdGrade = (hF - hB) / span2;
    this._slope.latGrade = (hR - hL) / span2;
    this._slope.pitch = clamp(Math.atan2(hF - hB, span2), -0.38, 0.38);
    this._slope.roll = clamp(Math.atan2(hR - hL, span2), -0.28, 0.28);
  }

  // Fit a plane through the terrain under the FL, FR, RL & RR tire contact patches
  _sampleFourWheelPlane(x, z, yaw, wb) {
    const fwdX = -Math.sin(yaw);
    const fwdZ = -Math.cos(yaw);
    const sideX = Math.cos(yaw) * wb.halfTrack;
    const sideZ = -Math.sin(yaw) * wb.halfTrack;
    const frontX = x + fwdX * wb.frontZ;
    const frontZ = z + fwdZ * wb.frontZ;
    const rearX = x - fwdX * wb.rearZ;
    const rearZ = z - fwdZ * wb.rearZ;

    const hFL = this.terrain.getHeight(frontX - sideX, frontZ - sideZ);
    const hFR = this.terrain.getHeight(frontX + sideX, frontZ + sideZ);
    const hRL = this.terrain.getHeight(rearX - sideX, rearZ - sideZ);
    const hRR = this.terrain.getHeight(rearX + sideX, rearZ + sideZ);

    const rise = ((hFL + hFR) - (hRL + hRR)) * 0.5;
    const tilt = ((hFR + hRR) - (hFL + hRL)) * 0.5;
    const length = wb.frontZ + wb.rearZ;
    const track = wb.halfTrack * 2;
    this._slope.fwdGrade = rise / length;
    this._slope.latGrade = tilt / track;
    this._slope.pitch = clamp(Math.atan2(rise, length), -VEHICLE_PITCH_MAX, VEHICLE_PITCH_MAX);
    this._slope.roll = clamp(Math.atan2(tilt, track), -VEHICLE_ROLL_MAX, VEHICLE_ROLL_MAX);
    // Mean wheel height, shifted from the wheel centroid back to the vehicle origin
    this._avgWheelY = (hFL + hFR + hRL + hRR) * 0.25
      - this._slope.fwdGrade * (wb.frontZ - wb.rearZ) * 0.5;
  }

  _resetGroundSmoothing(groundY) {
    this._prevGroundY = groundY;
    this._stepSmoothY = 0;
    this._wheelPlaneOffset = 0;
    this._footLiftL = 0;
    this._footLiftR = 0;
    this._pelvisDrop = 0;
    this._hoverLocked = false;
    this._hoverLockBlend = 0;
    this._hoverAltSeeded = false;
  }

  // Deterministic pseudo-random value in [0, 1) for idle glances and blinks
  _idleRand() {
    this._idleSeed = (Math.imul(this._idleSeed, 1664525) + 1013904223) >>> 0;
    return this._idleSeed / 4294967296;
  }

  _updateIdleMotion(dt, active) {
    const g = this._idleGlance;
    if (active) {
      this._idleTimer += dt;
    } else {
      this._idleTimer = 0;
      this._idleLookHold = 0;
      this._blinkTimer = Math.max(this._blinkTimer, 1.2);
      this._earTwitchEnv = 0;
      this._earTwitchElapsed = -1;
      this._earTwitchDoubleGap = 0;
      this._earTwitchTimer = Math.max(this._earTwitchTimer, 1.0);
      this._sighPhase = 0;
      this._sighEnv = 0;
      this._sighTimer = Math.max(this._sighTimer, 4.0);
    }
    const engaged = this._idleTimer > IDLE_LOOK_DELAY;

    if (engaged) {
      this._idleLookHold -= dt;
      if (this._idleLookHold <= 0) {
        this._idleLookHold = 1.8 + this._idleRand() * 2.0;
        g.yaw = (this._idleRand() * 2 - 1) * 0.34;
        g.pitch = -0.08 + this._idleRand() * 0.22;
        g.tilt = (this._idleRand() * 2 - 1) * 0.07;
        g.shift = (this._idleRand() * 2 - 1) * 0.026;
        g.curious = Math.abs(g.yaw) > 0.14 || g.pitch > 0.05 ? 1 : 0;
      }
      this._blinkTimer -= dt;
      if (this._blinkTimer <= 0 && this._blinkPhase <= 0) {
        this._blinkTimer = 3.2 + this._idleRand() * 3.3;
        this._blinkPhase = BLINK_DURATION;
      }

      // Seeded asymmetric ear-twitch scheduler (0.22s envelope: 0.05s fast attack, 0.17s eased decay; 20% double-flick)
      if (this._earTwitchElapsed >= 0) {
        this._earTwitchElapsed += dt;
        if (this._earTwitchElapsed >= 0.22) {
          this._earTwitchElapsed = -1;
          this._earTwitchEnv = 0;
        } else if (this._earTwitchElapsed < 0.05) {
          const u = this._earTwitchElapsed / 0.05;
          this._earTwitchEnv = u * (2 - u);
        } else {
          const r = (this._earTwitchElapsed - 0.05) / 0.17;
          this._earTwitchEnv = (1 - r) * (1 - r) * (1 + 2 * r);
        }
      } else if (this._earTwitchDoubleGap > 0) {
        this._earTwitchDoubleGap -= dt;
        if (this._earTwitchDoubleGap <= 0) {
          this._earTwitchDoubleGap = 0;
          this._earTwitchElapsed = 0;
        }
      } else {
        this._earTwitchEnv = 0;
        this._earTwitchTimer -= dt;
        if (this._earTwitchTimer <= 0) {
          this._earTwitchTimer = 2.2 + this._idleRand() * 3.3;
          const glanceDir = Math.abs(this._idleLookYaw) > 0.03
            ? (this._idleLookYaw < 0 ? 1 : -1)
            : (g.yaw < 0 ? 1 : -1);
          this._earTwitchSide = (this._idleRand() < 0.7 && glanceDir !== 0)
            ? glanceDir
            : (this._idleRand() < 0.5 ? -1 : 1);
          this._earTwitchElapsed = 0;
          this._earTwitchDoubleGap = this._idleRand() < 0.2 ? 0.12 : 0;
        }
      }

      // Occasional 0.8s contented sigh every ~9-14s idle
      if (this._sighPhase > 0) {
        this._sighPhase = Math.max(0, this._sighPhase - dt);
      } else {
        this._sighTimer -= dt;
        if (this._sighTimer <= 0) {
          this._sighTimer = 9.0 + this._idleRand() * 5.0;
          this._sighPhase = 0.8;
        }
      }
    }

    // Smoothstep ramp fades every idle offset in and out without a velocity kick
    this._idleRamp = clamp(this._idleRamp + (engaged ? dt / 0.6 : -dt / 0.35), 0, 1);
    this._idleBlend = this._idleRamp * this._idleRamp * (3 - 2 * this._idleRamp);
    this._sighEnv = this._sighPhase > 0 ? Math.sin((this._sighPhase / 0.8) * Math.PI) * this._idleBlend : 0;

    // Two-stage easing so each glance accelerates and settles like a real head turn
    const look = 1 - Math.exp(-8 * dt);
    g.easeYaw += (g.yaw - g.easeYaw) * look;
    g.easePitch += (g.pitch - g.easePitch) * look;
    g.easeTilt += (g.tilt - g.easeTilt) * look;
    this._idleLookYaw += (g.easeYaw - this._idleLookYaw) * look;
    this._idleLookPitch += (g.easePitch - this._idleLookPitch) * look;
    this._idleLookTilt += (g.easeTilt - this._idleLookTilt) * look;
    this._idleCurious += (g.curious - this._idleCurious) * look;
    this._idleShift += (g.shift - this._idleShift) * (1 - Math.exp(-2.2 * dt));

    // A blink already in progress always finishes, so the eyes never stick or pop open
    this._blinkPhase = Math.max(0, this._blinkPhase - dt);
    const lid = Math.sin((this._blinkPhase / BLINK_DURATION) * Math.PI);
    const eyeClose = Math.max(lid * 0.88, this._sighEnv * 0.4);
    const { eyes, brows } = this.models.bear;
    if (eyes) {
      for (let i = 0; i < eyes.length; i++) eyes[i].scale.y = 1 - eyeClose;
    }
    if (brows) {
      const browY = this._browBaseY + this._idleCurious * this._idleBlend * 0.008 - Math.max(lid, this._sighEnv * 0.5) * 0.003;
      for (let i = 0; i < brows.length; i++) brows[i].position.y = browY;
    }
  }

  // Damped height of each foot's terrain above the lower foot, plus the hip drop that keeps both planted
  _updateFootPlacement(dt, strideAmt) {
    let liftL = 0;
    let liftR = 0;
    let drop = 0;
    if (this.mode === 'walk' && this.grounded) {
      const fwdX = -Math.sin(this.yaw);
      const fwdZ = -Math.cos(this.yaw);
      const sideX = Math.cos(this.yaw) * 0.16;
      const sideZ = -Math.sin(this.yaw) * 0.16;
      const reach = Math.sin(this.animTime) * 0.22 * strideAmt;
      const groundY = this.pos.y;
      // The root already rolls partway onto the side slope
      const rollRise = Math.tan(this._roll) * 0.16;
      const dL = clamp(
        this.terrain.getHeight(this.pos.x - sideX - fwdX * reach, this.pos.z - sideZ - fwdZ * reach) - groundY + rollRise,
        -0.22, 0.28
      );
      const dR = clamp(
        this.terrain.getHeight(this.pos.x + sideX + fwdX * reach, this.pos.z + sideZ + fwdZ * reach) - groundY - rollRise,
        -0.22, 0.28
      );
      drop = Math.max(0, -Math.min(dL, dR));
      liftL = Math.max(0, dL + drop);
      liftR = Math.max(0, dR + drop);
    }
    const damp = 1 - Math.exp(-18 * dt);
    this._footLiftL += (liftL - this._footLiftL) * damp;
    this._footLiftR += (liftR - this._footLiftR) * damp;
    this._pelvisDrop += (drop - this._pelvisDrop) * damp;
  }

  _updateNozzleGimbal(dt, t, forward, turn, isFlying) {
    const b = this.models.bear;
    if (!b.nozzleL || !b.nozzleR) return;
    let pitch = 0;
    let yawDiff = 0;
    let roll = 0;
    let splayTrim = 0;
    if (isFlying) {
      // Exhaust vectors aft (-rotX) smoothly with hover-to-forward blend and ahead (+rotX) under air-brake
      const fwdBlend = this._jetpackForwardBlend;
      const revPitch = forward < 0 ? -forward * 0.05 : 0;
      pitch = this._isAirBraking ? 0.15 : (-fwdBlend * 0.13 + revPitch);
      yawDiff = turn * 0.05;
      roll = turn * 0.12;
      const hoverTrim = clamp(1 - fwdBlend * 1.35, 0, 1);
      pitch += Math.sin(t * 3.1) * 0.022 * hoverTrim;
      roll += Math.sin(t * 2.3 + 0.8) * 0.022 * hoverTrim;
      if (this._hoverLockBlend > 0.001) {
        const errTrim = clamp(this._hoverHoldErr * 0.055, -0.06, 0.06) * this._hoverLockBlend;
        pitch += errTrim * 0.7;
        splayTrim = errTrim;
      }
    }
    const damp = 1 - Math.exp(-11 * dt);
    const max = NOZZLE_GIMBAL_MAX;
    const rzL = clamp(roll + splayTrim, -max, max);
    const rzR = clamp(roll - splayTrim, -max, max);
    b.nozzleL.rotation.x += (clamp(pitch + yawDiff, -max, max) - b.nozzleL.rotation.x) * damp;
    b.nozzleR.rotation.x += (clamp(pitch - yawDiff, -max, max) - b.nozzleR.rotation.x) * damp;
    b.nozzleL.rotation.z += (rzL - b.nozzleL.rotation.z) * damp;
    b.nozzleR.rotation.z += (rzR - b.nozzleR.rotation.z) * damp;
  }

  _bindInput() {
    window.addEventListener('keydown', (e) => {
      if (document.activeElement && document.activeElement.tagName === 'INPUT') return;
      this.keys[e.code] = true;
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
      if (e.code === 'KeyV') {
        this.cycleCameraMode();
      } else if (e.code === 'KeyB') {
        this.triggerEmote('wave');
      } else if (e.code === 'KeyY') {
        this.triggerEmote('cheer');
      }
    });
    window.addEventListener('keyup', (e) => {
      this.keys[e.code] = false;
    });

    const canvas = document.getElementById('c');
    canvas.addEventListener('mousedown', (e) => {
      this.dragging = true;
      this.lastMouse.x = e.clientX;
      this.lastMouse.y = e.clientY;
      this._orbitHoldTimer = 2.2;
      this._autoFollowRamp = 0;
      this._idleOrbitTimer = 0;
      this._idleAutoCenterRamp = 0;
    });
    window.addEventListener('mouseup', () => { this.dragging = false; });
    window.addEventListener('mousemove', (e) => {
      if (!this.dragging) return;
      const dx = e.clientX - this.lastMouse.x;
      const dy = e.clientY - this.lastMouse.y;
      this.lastMouse.x = e.clientX;
      this.lastMouse.y = e.clientY;
      const dYaw = -dx * 0.006;
      const dPitch = this.cameraMode === 'firstPerson' ? -dy * 0.005 : dy * 0.005;
      this.camYaw += dYaw;
      this._camPitchBlendTarget = null;
      if (this.cameraMode === 'firstPerson') {
        this.camPitch = clamp(this.camPitch + dPitch, -0.78, 0.85);
      } else {
        this.camPitch = clamp(this.camPitch + dPitch, -0.1, 1.15);
      }
      const instYawVel = clamp(dYaw * 48, -7.5, 7.5);
      const instPitchVel = clamp(dPitch * 48, -5.0, 5.0);
      this._camYawVel = this._camYawVel * 0.45 + instYawVel * 0.55;
      this._camPitchVel = this._camPitchVel * 0.45 + instPitchVel * 0.55;
      this._orbitHoldTimer = 2.2;
      this._autoFollowRamp = 0;
      this._idleOrbitTimer = 0;
      this._idleAutoCenterRamp = 0;
    });
    canvas.addEventListener('wheel', (e) => {
      this._targetCamZoom = Math.max(0.55, Math.min(2.2, this._targetCamZoom + e.deltaY * 0.0008));
      this._idleOrbitTimer = 0;
      this._idleAutoCenterRamp = 0;
    }, { passive: true });

    const clearInput = () => {
      for (const code of Object.keys(this.keys)) {
        this.keys[code] = false;
      }
      this.dragging = false;
      this._camYawVel = 0;
      this._camPitchVel = 0;
    };
    window.addEventListener('blur', clearInput);
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) clearInput();
    });
  }

  _syncFirstPersonVisibility() {
    const bear = this.models && this.models.bear;
    if (!bear) return;
    const isBearMode = this.mode === 'walk' || this.mode === 'jetpack';
    let hideHead = false;
    if (isBearMode) {
      const eyeY = this.pos.y + this._stepSmoothY + this._camEyeYCur;
      const dx = this.camera.position.x - this.pos.x;
      const dy = this.camera.position.y - eyeY;
      const dz = this.camera.position.z - this.pos.z;
      const nearEye = (dx * dx + dy * dy + dz * dz) < 0.85 * 0.85;
      if (this.cameraMode === 'firstPerson') {
        hideHead = nearEye || this._camModeBlend > 0.72;
      } else {
        hideHead = this._camModeBlend < 1 && nearEye;
      }
    }
    if (bear.head) bear.head.visible = !hideHead;
    if (this._scarfGroup) this._scarfGroup.visible = !hideHead && this.outfit === 'winter';
  }

  setCameraMode(mode) {
    if (!CAMERA_MODES.includes(mode)) return;
    const changed = this.cameraMode !== mode;
    const prevMode = this.cameraMode;
    this.cameraMode = mode;
    const lo = mode === 'firstPerson' ? -0.78 : -0.1;
    const hi = mode === 'firstPerson' ? 0.85 : 1.15;
    const clampedPitch = clamp(this.camPitch, lo, hi);
    if (changed) {
      this._camModeFromPos.copy(this.camera.position);
      this._camModeFromLook.copy(this._smoothLookAt);
      this._camModeBlend = 0;
      if (prevMode === 'firstPerson') {
        this._camPosVel.set(0, 0, 0);
        this._lookPosVel.set(0, 0, 0);
      } else {
        this._camPosVel.multiplyScalar(0.2);
        this._lookPosVel.multiplyScalar(0.2);
      }
      this._camPitchVel = 0;
      this._camPitchBlendTarget = Math.abs(clampedPitch - this.camPitch) > 0.0001 ? clampedPitch : null;
    } else {
      this.camPitch = clampedPitch;
      this._camPitchBlendTarget = null;
    }
    this._syncFirstPersonVisibility();
    if (changed) {
      this.audio?.playCameraSwitch?.(this.cameraMode);
      const meta = CAMERA_MODE_META[this.cameraMode];
      if (meta && typeof window !== 'undefined') {
        window.__CORNELL__?.hud?.showBanner?.('CAMERA', meta.label, meta.sub, 1500);
      }
    }
  }

  cycleCameraMode() {
    const idx = CAMERA_MODES.indexOf(this.cameraMode);
    const next = CAMERA_MODES[(idx + 1) % CAMERA_MODES.length];
    this.setCameraMode(next);
    return this.cameraMode;
  }

  triggerEmote(name) {
    if (name !== 'wave' && name !== 'cheer') return false;
    if (this.mode !== 'walk' && this.mode !== 'jetpack') return false;

    const duration = name === 'cheer' ? 1.35 : 1.85;
    this._emote.active = name;
    this._emote.lastName = name;
    this._emote.elapsed = 0;
    this._emote.duration = duration;

    if (name === 'cheer') {
      if (this.mode === 'walk' && this.grounded) {
        this.vy = 8.2;
        this.grounded = false;
        this._stepSmoothY = 0;
        this._coyoteTimer = 0;
        this._jumpBufferTimer = 0;
        this._sinceJump = 0;
        this._squashY = 1.18;
        this._squashVel = 1.2;
        this._earBounce = 1.0;
      } else {
        this._earBounce = Math.max(this._earBounce, 0.9);
      }
      // 10-particle Carnelian-and-gold celebratory sparkle burst (zero-GC instanced pool)
      for (let i = 0; i < 10; i++) {
        const ang = (i / 10) * Math.PI * 2 + Math.random() * 0.4;
        const spd = 1.8 + Math.random() * 1.9;
        const isGold = (i & 1) === 0;
        this._spawnParticle(
          this.pos.x + Math.cos(ang) * 0.35,
          this.pos.y + 1.85 + Math.random() * 0.35,
          this.pos.z + Math.sin(ang) * 0.35,
          Math.cos(ang) * spd,
          2.2 + Math.random() * 2.0,
          Math.sin(ang) * spd,
          0.55 + Math.random() * 0.25,
          0.22,
          -0.18,
          isGold ? 1.0 : 0.78, isGold ? 0.88 : 0.14, isGold ? 0.35 : 0.14,
          isGold ? 1.0 : 1.0,  isGold ? 0.98 : 0.36, isGold ? 0.82 : 0.26
        );
      }
    } else {
      this._earBounce = Math.max(this._earBounce, 0.75);
    }

    this.audio?.playEmote?.(name);
    return true;
  }

  setMode(mode) {
    if (!MODE_CONFIG[mode]) return;
    const prevMode = this.mode;
    this.mode = mode;
    if (prevMode !== mode) {
      this._modeCamTimer = 0.55;
      this._camPosVel.multiplyScalar(0.35);
      this._lookPosVel.multiplyScalar(0.35);
    }
    this._fpStrideRoll = 0;
    this._fpStridePitch = 0;
    this._otsStrideRoll = 0;
    this._sprintSwayBlend = 0;
    for (const m of Object.values(this.models)) m.group.visible = false;

    // Reset brake lights, steering, angular velocity, suspension & drift slip on mode switch
    this._coyoteTimer = 0;
    this._jumpBufferTimer = 0;
    this._jumpCarrySpeed = 0;
    this._landCarryTimer = 0;
    this._sinceJump = 0;
    this._jetpackDive = 0;
    this._jetpackAirspeedNorm = 0;
    this._contrailAccum = 0;
    this._steerAngle = 0;
    this._bikeCounterLean = 0;
    this._bikeLeanVel = 0;
    this._prevBikeTurn = 0;
    this._yawVel = 0;
    this._accelRate = 0;
    this._suspPitch = 0;
    this._suspPitchVel = 0;
    this._suspRoll = 0;
    this._suspRollVel = 0;
    this._suspHeave = 0;
    this._suspHeaveVel = 0;
    this._driftSlip = 0;
    this._landFlex = 0;
    this._landFlexVel = 0;
    this._landFollow = 0;
    this._landFollowVel = 0;
    this._landImpact = 0;
    this._landLeadSide = 1;
    this._landSlopePitch = 0;
    this._landSlopeRoll = 0;
    this._pivotTimer = 0;
    this._pivotDir = 0;
    this._pivotEnv = 0;
    this._pivotCooldown = 0;
    this._prevTurn = 0;
    this._stopPlant = 0;
    this._stopPlantTimer = 0;
    this._stopPlantCooldown = 0;
    this._stopPlantScuffDone = false;
    this._snapTurnTimer = 0;
    this._snapTurnDir = 0;
    this._snapTurnEnv = 0;
    this._sprintCornerLean = 0;
    this._stopNodCooldown = 0;
    this._wasVehicleDecel = false;
    this._camCollHoldTimer = 0;
    this._camCollReleaseT = 0;
    this._jetpackForwardBlend = 0;
    this._jetpackPitchVel = 0;
    this._jetpackRollVel = 0;
    this._jpShakeBlend = 0;
    this._hoverLocked = false;
    this._hoverLockBlend = 0;
    this._hoverAltSeeded = false;
    this._hoverHoldErr = 0;
    this._jpBoostGlow = 0;
    this._jpHoverLedBlend = 0;
    this._highBeamFlare = 0;
    if (this.models.bear?.materials?.nozzleThroat) {
      const tm = this.models.bear.materials.nozzleThroat;
      tm.color.copy(this._jpThroatIdleColor);
      tm.emissive.copy(this._jpThroatIdleEmissive);
      tm.emissiveIntensity = 1.2;
    }
    if (this.models.bear?.jpHoverLed?.material) {
      const m = this.models.bear.jpHoverLed.material;
      m.color.copy(this._jpLedIdleColor);
      m.emissive.copy(this._jpLedIdleColor);
      m.emissiveIntensity = m.userData._baseEmissive ?? 1.4;
    }
    if (this.models.bear?.jpLeds?.length) {
      for (let i = 0; i < this.models.bear.jpLeds.length; i++) {
        const lm = this.models.bear.jpLeds[i]?.material;
        if (lm) lm.emissiveIntensity = lm.userData._baseEmissive ?? 1.5;
      }
    }
    this._resetGroundSmoothing(this.pos.y);
    for (const m of Object.values(this.models)) {
      if (m.bodyGroup) {
        m.bodyGroup.position.y = 0;
        m.bodyGroup.rotation.set(0, 0, 0);
      }
      if (m.steerGroup) {
        m.steerGroup.rotation.y = 0;
      }
    }
    this._brakeGlow = 0;
    this._tireDustCooldown = 0;
    this._reverseCamPull = 0;
    this._setTaillightBrake(this.models.car, 0);
    this._setTaillightBrake(this.models.tcat, 0);
    this._setTaillightBrake(this.models.dragon, 0);
    this._reverseGlow = 0;
    this._setReverseLights(this.models.car, 0);
    this._setReverseLights(this.models.tcat, 0);
    this.audio?.setVehicleMotion?.(mode, 0, false, 0);

    // Seamless momentum handoff between grounded modes and jetpack
    if (mode === 'jetpack' && prevMode !== 'jetpack') {
      this.vel.set(-Math.sin(this.yaw) * this.speed, 0, -Math.cos(this.yaw) * this.speed);
    } else if (prevMode === 'jetpack' && mode !== 'jetpack') {
      const nextCfg = MODE_CONFIG[mode];
      const fwdSpd = -Math.sin(this.yaw) * this.vel.x - Math.cos(this.yaw) * this.vel.z;
      this.speed = clamp(fwdSpd, -nextCfg.maxSpeed, nextCfg.sprintSpeed);
    }

    if (mode === 'walk' || mode === 'jetpack') {
      this.models.bear.group.visible = true;
      if (this.models.bear.jetpackGroup) {
        this.models.bear.jetpackGroup.visible = true;
      }
      if (mode === 'jetpack') {
        if (this.grounded) {
          this.vy = 14;
          this.grounded = false;
          this._squashY = 1.16;
          this._squashVel = 1.2;
          this._earBounce = 1.0;
          this._spawnDustBurst(this.pos.x, this.pos.y, this.pos.z, 8, 3.0);
          this._spawnLandingRing(this.pos.x, this.pos.y, this.pos.z, 3.0, 0xf7dda8);
          this.audio?.playJump?.(true);
        } else if (prevMode !== 'jetpack') {
          this.vy = Math.max(this.vy, 11.5);
          this._squashY = 1.14;
          this._squashVel = 1.1;
          this._earBounce = 0.9;
          this._spawnDualExhaust(0.145, 0.82, 0.34, 3.6, -2.8, true);
          this._spawnDualExhaust(0.145, 0.82, 0.34, 2.8, -2.2, false);
          this.audio?.playJump?.(true);
        }
      }
    } else if (this.models[mode]) {
      this._emote.active = null;
      this._emote.blend = 0;
      this.models[mode].group.visible = true;
    }

    this._syncFirstPersonVisibility();

    if (mode !== 'jetpack') {
      this.audio?.setJetpackThrust?.(0, false, false);
    }
  }

  _sampleCameraFootprintMax(x, z, radius = 0.65) {
    const t = this.terrain;
    let h = t.getHeight(x, z);
    const hx1 = t.getHeight(x + radius, z);
    if (hx1 > h) h = hx1;
    const hx2 = t.getHeight(x - radius, z);
    if (hx2 > h) h = hx2;
    const hz1 = t.getHeight(x, z + radius);
    if (hz1 > h) h = hz1;
    const hz2 = t.getHeight(x, z - radius);
    if (hz2 > h) h = hz2;
    return h;
  }

  _resolveTerrainCameraClearance(anchorX, anchorY, anchorZ, minClearance, dt, snap = false) {
    const dx = this._desiredCam.x - anchorX;
    const dy = this._desiredCam.y - anchorY;
    const dz = this._desiredCam.z - anchorZ;

    // Sample intermediate boom points (t = 0.4, 0.7) plus 5-point camera footprint at t = 1.0
    const g04 = this.terrain.getHeight(anchorX + dx * 0.4, anchorZ + dz * 0.4);
    const g07 = this.terrain.getHeight(anchorX + dx * 0.7, anchorZ + dz * 0.7);
    const fp10 = this._sampleCameraFootprintMax(this._desiredCam.x, this._desiredCam.z, 0.65);

    const int04 = (g04 + minClearance * 0.85) - (anchorY + dy * 0.4);
    const int07 = (g07 + minClearance * 0.95) - (anchorY + dy * 0.7);
    const int10 = (fp10 + minClearance) - this._desiredCam.y;
    const boomIntrusion = Math.max(0, int04, int07, int10 * 0.75);
    const targetPull = clamp(boomIntrusion / 6.0, 0, 0.35);

    // Speed-adaptive smoothstepped release rate (2.4 at rest -> 4.0 at sprint/vehicle speed)
    const absSpd = this.mode === 'jetpack'
      ? Math.hypot(this.vel.x, this.vy, this.vel.z)
      : Math.abs(this.speed);
    const baseReleaseRate = 2.4 + 1.6 * clamp(absSpd / 18.0, 0, 1);
    const uRel = clamp(this._camCollReleaseT, 0, 1);
    const smoothRel = uRel * uRel * (3 - 2 * uRel);
    const releaseRate = baseReleaseRate * (0.25 + 0.75 * smoothRel);

    let pullIntruding = false;
    if (snap) {
      this._camBoomPull = targetPull;
      this._camCollHoldTimer = 0;
      this._camCollReleaseT = 0;
    } else if (targetPull > this._camBoomPull + 0.0005) {
      pullIntruding = true;
      this._camCollHoldTimer = 0.18;
      this._camCollReleaseT = 0;
      this._camBoomPull += (targetPull - this._camBoomPull) * (1 - Math.exp(-24.0 * dt));
    } else if (targetPull < this._camBoomPull) {
      if (this._camCollHoldTimer <= 0) {
        this._camBoomPull += (targetPull - this._camBoomPull) * (1 - Math.exp(-releaseRate * dt));
        if (this._camBoomPull < 0.0002 && targetPull === 0) this._camBoomPull = 0;
      }
    }

    const scale = 1 - this._camBoomPull;
    const px = anchorX + dx * scale;
    const py = anchorY + dy * scale;
    const pz = anchorZ + dz * scale;

    const pulledFpMax = this._camBoomPull > 0.002
      ? this._sampleCameraFootprintMax(px, pz, 0.65)
      : fp10;
    const crestLift = Math.max(
      0,
      (g04 + minClearance * 0.8) - (anchorY + (py - anchorY) * 0.4),
      (g07 + minClearance * 0.9) - (anchorY + (py - anchorY) * 0.7)
    );
    const targetLift = Math.max(0, (pulledFpMax + minClearance) - py, crestLift);

    let liftIntruding = false;
    if (snap) {
      this._camTerrainLift = targetLift;
    } else if (targetLift > this._camTerrainLift + 0.0005) {
      liftIntruding = true;
      this._camCollHoldTimer = 0.18;
      this._camCollReleaseT = 0;
      this._camTerrainLift += (targetLift - this._camTerrainLift) * (1 - Math.exp(-22.0 * dt));
    } else if (targetLift < this._camTerrainLift) {
      if (this._camCollHoldTimer <= 0) {
        this._camTerrainLift += (targetLift - this._camTerrainLift) * (1 - Math.exp(-releaseRate * dt));
        if (this._camTerrainLift < 0.0002 && targetLift === 0) this._camTerrainLift = 0;
      }
    }

    if (!snap && !pullIntruding && !liftIntruding) {
      if (this._camCollHoldTimer > 0) {
        this._camCollHoldTimer = Math.max(0, this._camCollHoldTimer - dt);
      } else if (this._camBoomPull > 0.0002 || this._camTerrainLift > 0.0002) {
        this._camCollReleaseT = Math.min(1, this._camCollReleaseT + dt / 0.35);
      } else {
        this._camCollReleaseT = 0;
      }
    }

    const resolvedY = Math.max(py + this._camTerrainLift, pulledFpMax + minClearance);
    this._desiredCam.set(px, resolvedY, pz);
  }

  resetCamera() {
    this.camYaw = this.yaw;
    this.camPitch = this.cameraMode === 'firstPerson' ? 0 : 0.12;
    this.camZoom = 1.0;
    this._targetCamZoom = 1.0;
    this._snapCamera();
  }

  _snapCamera() {
    this._camPosVel.set(0, 0, 0);
    this._lookPosVel.set(0, 0, 0);
    this._camVelLead.set(0, 0, 0);
    this._fovVel = 0;
    this._camAccelLag = 0;
    this._camLatShift = 0;
    this._camYawVel = 0;
    this._camPitchVel = 0;
    this._camModeBlend = 1;
    this._camPitchBlendTarget = null;
    this._targetCamZoom = this.camZoom;
    this._orbitHoldTimer = 0;
    this._autoFollowRamp = 1;
    this._idleOrbitTimer = 0;
    this._idleAutoCenterRamp = 0;
    this._headBobY = 0;
    this._headBobSway = 0;
    this._fpStrideRoll = 0;
    this._fpStridePitch = 0;
    this._otsStrideRoll = 0;
    this._sprintSwayBlend = 0;
    this._strideBobY = 0;
    this._strideBobX = 0;
    this._strideBobBlend = 0;
    this._reverseCamPull = 0;
    this._jetpackCamPitch = 0;
    this._camCollHoldTimer = 0;
    this._camCollReleaseT = 0;
    const cfg = MODE_CONFIG[this.mode] || MODE_CONFIG.walk;
    this._camDistCur = cfg.camDist;
    this._camHCur = cfg.camH;
    this._camEyeYCur = FIRST_PERSON_EYE_Y[this.mode] || 1.82;
    this._modeCamTimer = 0;
    if (this.cameraMode === 'firstPerson') {
      const eyeH = FIRST_PERSON_EYE_Y[this.mode] || 1.82;
      this._desiredCam.set(this.pos.x, this.pos.y + eyeH, this.pos.z);
      const camGround = this.terrain.getHeight(this._desiredCam.x, this._desiredCam.z) + 0.55;
      if (this._desiredCam.y < camGround) this._desiredCam.y = camGround;
      this.camera.position.copy(this._desiredCam);
      const cosP = Math.cos(this.camPitch);
      this._smoothLookAt.set(
        this._desiredCam.x - Math.sin(this.camYaw) * cosP * 18,
        this._desiredCam.y + Math.sin(this.camPitch) * 18,
        this._desiredCam.z - Math.cos(this.camYaw) * cosP * 18
      );
      this.camera.lookAt(this._smoothLookAt);
      this._camModeFromPos.copy(this.camera.position);
      this._camModeFromLook.copy(this._smoothLookAt);
      this._syncFirstPersonVisibility();
      return;
    }

    if (this.cameraMode === 'shoulder') {
      const dist = cfg.camDist * 0.52 * this.camZoom;
      const horiz = Math.cos(this.camPitch) * dist;
      const vert = Math.sin(this.camPitch) * dist + cfg.camH * 0.34;
      const rightX = Math.cos(this.camYaw);
      const rightZ = -Math.sin(this.camYaw);
      this._desiredCam.set(
        this.pos.x + Math.sin(this.camYaw) * horiz + rightX * 0.92,
        this.pos.y + vert,
        this.pos.z + Math.cos(this.camYaw) * horiz + rightZ * 0.92
      );
      this._resolveTerrainCameraClearance(
        this.pos.x + rightX * 0.58,
        this.pos.y + 1.85,
        this.pos.z + rightZ * 0.58,
        1.35,
        0,
        true
      );
      this.camera.position.copy(this._desiredCam);
      this._smoothLookAt.set(
        this.pos.x - Math.sin(this.camYaw) * 3.2 + rightX * 0.58,
        this.pos.y + 1.85,
        this.pos.z - Math.cos(this.camYaw) * 3.2 + rightZ * 0.58
      );
      this.camera.lookAt(this._smoothLookAt);
      this._camModeFromPos.copy(this.camera.position);
      this._camModeFromLook.copy(this._smoothLookAt);
      this._syncFirstPersonVisibility();
      return;
    }

    const dist = cfg.camDist * this.camZoom;
    const horiz = Math.cos(this.camPitch) * dist;
    const vert = Math.sin(this.camPitch) * dist + cfg.camH * 0.45;
    this._desiredCam.set(
      this.pos.x + Math.sin(this.camYaw) * horiz,
      this.pos.y + vert,
      this.pos.z + Math.cos(this.camYaw) * horiz
    );
    this._resolveTerrainCameraClearance(
      this.pos.x,
      this.pos.y + 2.2,
      this.pos.z,
      1.65,
      0,
      true
    );
    this.camera.position.copy(this._desiredCam);
    this._smoothLookAt.set(this.pos.x, this.pos.y + 2.2, this.pos.z);
    this.camera.lookAt(this._smoothLookAt);
    this._camModeFromPos.copy(this.camera.position);
    this._camModeFromLook.copy(this._smoothLookAt);
    this._syncFirstPersonVisibility();
  }

  teleport(x, z, yaw = 0) {
    const y = this.terrain.getHeight(x, z);
    this.pos.set(x, y + (this.mode === 'jetpack' ? 6 : 0.05), z);
    this.vel.set(0, 0, 0);
    this.speed = 0;
    this._prevSpeed = 0;
    this.vy = 0;
    this._coyoteTimer = 0;
    this._jumpBufferTimer = 0;
    this._sinceJump = 0;
    this._jetpackDive = 0;
    this._jetpackAirspeedNorm = 0;
    this._jetpackForwardBlend = 0;
    this._jetpackPitchVel = 0;
    this._jetpackRollVel = 0;
    this._jetpackCamPitch = 0;
    this._contrailAccum = 0;
    this.yaw = yaw;
    this.camYaw = yaw;
    this._pitch = 0;
    this._roll = 0;
    this._yawVel = 0;
    this._accelRate = 0;
    this._steerAngle = 0;
    this._bikeCounterLean = 0;
    this._bikeLeanVel = 0;
    this._prevBikeTurn = 0;
    this._suspPitch = 0;
    this._suspPitchVel = 0;
    this._suspRoll = 0;
    this._suspRollVel = 0;
    this._suspHeave = 0;
    this._suspHeaveVel = 0;
    this._stopNodCooldown = 0;
    this._wasVehicleDecel = false;
    this._driftSlip = 0;
    this._landFlex = 0;
    this._landFlexVel = 0;
    this._landFollow = 0;
    this._landFollowVel = 0;
    this._landImpact = 0;
    this._landLeadSide = 1;
    this._landSlopePitch = 0;
    this._landSlopeRoll = 0;
    this._pivotTimer = 0;
    this._pivotDir = 0;
    this._pivotEnv = 0;
    this._pivotCooldown = 0;
    this._prevTurn = 0;
    this._stopPlant = 0;
    this._stopPlantTimer = 0;
    this._stopPlantCooldown = 0;
    this._stopPlantScuffDone = false;
    this._snapTurnTimer = 0;
    this._snapTurnDir = 0;
    this._snapTurnEnv = 0;
    this._sprintCornerLean = 0;
    this._resetGroundSmoothing(y);
    this._torsoYaw = 0;
    this._prevSlopePitch = 0;
    this._prevSlopeRoll = 0;
    this._slopePosture = 0;
    this._climb = 0;
    this._descend = 0;
    for (const m of Object.values(this.models)) {
      if (m.bodyGroup) {
        m.bodyGroup.position.y = 0;
        m.bodyGroup.rotation.set(0, 0, 0);
      }
      if (m.steerGroup) {
        m.steerGroup.rotation.y = 0;
      }
      if (m.suspUnits) {
        for (let i = 0; i < m.suspUnits.length; i++) {
          m.suspUnits[i].mesh.scale.y = 1;
        }
      }
    }
    this._camDip = 0;
    this._camDipVel = 0;
    this._camRoll = 0;
    this._camTerrainLift = 0;
    this._camBoomPull = 0;
    this._camCollHoldTimer = 0;
    this._camCollReleaseT = 0;
    this._snapCamera();
  }

  _updateBearWeatherMaterials(dt) {
    const b = this.models.bear;
    if (!b) return;
    const w = typeof window !== 'undefined' ? window.__CORNELL__?.weather : null;
    const targetWet = (w && w.weather === 'rain') ? clamp(w.rainWetness ?? 1, 0, 1) : 0;
    const targetFrost = (w && (w.weather === 'winter' || w.season === 'winter')) ? 1 : 0;
    const dampW = 1 - Math.exp(-3.5 * dt);

    this._bearWetness += (targetWet - this._bearWetness) * dampW;
    if (this._bearWetness < 0.001 && targetWet === 0) this._bearWetness = 0;
    this._bearFrost += (targetFrost - this._bearFrost) * dampW;
    if (this._bearFrost < 0.001 && targetFrost === 0) this._bearFrost = 0;

    const wet = this._bearWetness;
    const mats = b.materials;
    if (mats?.fur) {
      mats.fur.roughness = this._bearFurBaseRoughness + (0.46 - this._bearFurBaseRoughness) * wet;
      mats.fur.metalness = this._bearFurBaseMetalness + (0.10 - this._bearFurBaseMetalness) * wet;
      mats.fur.color.copy(this._bearFurBaseColor).lerp(this._bearFurDarkColor, wet * 0.16);
    }
    if (mats?.tanFur) {
      mats.tanFur.roughness = this._bearTanBaseRoughness + (0.46 - this._bearTanBaseRoughness) * wet;
      mats.tanFur.metalness = this._bearTanBaseMetalness + (0.09 - this._bearTanBaseMetalness) * wet;
      mats.tanFur.color.copy(this._bearTanBaseColor).lerp(this._bearTanDarkColor, wet * 0.16);
    }
    const garmentMat = this._outfitRig?.garmentPrimaryMat;
    if (garmentMat) {
      const targetGarmentRough = Math.min(this._bearGarmentBaseRoughness, 0.48);
      garmentMat.roughness = this._bearGarmentBaseRoughness + (targetGarmentRough - this._bearGarmentBaseRoughness) * wet;
      garmentMat.color.copy(this._bearGarmentBaseColor).lerp(this._bearGarmentDarkColor, wet * 0.14);
    }

    if (b.snowFrostMat && b.snowFrostMeshes) {
      const frostOpacity = this._bearFrost * 0.88;
      b.snowFrostMat.opacity = frostOpacity;
      const showFrost = frostOpacity >= 0.01;
      for (let i = 0; i < b.snowFrostMeshes.length; i++) {
        b.snowFrostMeshes[i].visible = showFrost;
      }
    }
  }

  _updateBearAnimation(dt, t, forward, turn, boost) {
    const b = this.models.bear;
    this._updateBearWeatherMaterials(dt);
    const sdt = Math.min(dt, 0.05);
    const damp8 = 1 - Math.exp(-8 * dt);
    const damp10 = 1 - Math.exp(-10 * dt);
    const damp12 = 1 - Math.exp(-12 * dt);
    const absSpd = Math.abs(this.speed);
    const walkNorm = clamp(absSpd / 12, 0, 1.5);
    const strideAmt = Math.min(1, walkNorm);
    const isFlying = this.mode === 'jetpack' && !this.grounded;
    const isWalking = this.grounded && absSpd > 0.35;
    const isIdle = this.grounded && !isWalking;

    this._updateIdleMotion(
      dt,
      isIdle && forward === 0 && turn === 0 && !this._emote.active && this._emote.blend < 0.05
    );
    this._updateFootPlacement(dt, strideAmt);
    this._updateNozzleGimbal(dt, t, forward, turn, isFlying);
    const idleBlend = this._idleBlend * (1 - this._emote.blend);
    const hipLiftL = stepHipAngle(this._footLiftL);
    const hipLiftR = stepHipAngle(this._footLiftR);

    // Signed travel grade: > 0 climbing, < 0 descending, whichever way the bear faces
    const travelDir = this.speed < 0 ? -1 : 1;
    const travelGrade = (this.mode === 'walk' && this.grounded)
      ? this._slope.pitch * travelDir * clamp(absSpd / 2.5, 0, 1)
      : 0;
    const damp6 = 1 - Math.exp(-6 * dt);
    this._climb += (clamp((travelGrade - 0.02) / 0.24, 0, 1) - this._climb) * damp6;
    this._descend += (clamp((-travelGrade - 0.02) / 0.24, 0, 1) - this._descend) * damp6;
    const climb = this._climb;
    const descendAmt = this._descend;

    // 1. Damped squash-and-stretch spring on bear.group.scale & weighted landing flex spring
    const springF = (1 - this._squashY) * 120 - this._squashVel * 14;
    this._squashVel += springF * sdt;
    this._squashY = clamp(this._squashY + this._squashVel * sdt, 0.72, 1.24);
    const invXZ = 1 / Math.sqrt(this._squashY);
    b.group.scale.set(invXZ, this._squashY, invXZ);

    const flexF = -this._landFlex * 95 - this._landFlexVel * 13;
    this._landFlexVel += flexF * sdt;
    this._landFlex = clamp(this._landFlex + this._landFlexVel * sdt, 0, 1);

    // Secondary critically-damped landing follow-through spring (peaks after knee compression recedes)
    const followF = (this._landFlex * 0.78 - this._landFollow) * 36 - this._landFollowVel * 12.0;
    this._landFollowVel += followF * sdt;
    this._landFollow = clamp(this._landFollow + this._landFollowVel * sdt, 0, 1);
    if (this._landFollow < 0.0005 && Math.abs(this._landFollowVel) < 0.001 && this._landFlex < 0.001) {
      this._landFollow = 0;
      this._landFollowVel = 0;
    }
    const landRebound = (this.mode === 'walk' && this.grounded)
      ? clamp(this._landFollow - this._landFlex * 0.72, 0, 1)
      : 0;
    if (this._landFlex < 0.01 && this._landFollow < 0.01) {
      const landDecay = Math.exp(-8 * dt);
      this._landImpact *= landDecay;
      this._landSlopePitch *= landDecay;
      this._landSlopeRoll *= landDecay;
    }
    const landDownhill = clamp(-this._landSlopePitch / 0.28, 0, 1);
    const landUphill = clamp(this._landSlopePitch / 0.28, 0, 1);

    // Smooth bell envelope around jump apex (vy ~= 0) once clear of the ground
    const jumpApex = (!this.grounded && this.mode === 'walk' && this.altitude > 0.22)
      ? Math.exp(-Math.pow(this.vy / 3.1, 2)) * clamp((this.altitude - 0.22) / 0.45, 0, 1)
      : 0;
    if (jumpApex > 0.01) {
      this._earBounce = Math.max(this._earBounce, jumpApex * 0.55);
    }
    if (landRebound > 0.01) {
      this._earBounce = Math.max(this._earBounce, landRebound * 0.28);
    }

    // Asymmetric sprint-to-idle deceleration foot-plant envelope: 0.07s sharp heel-strike attack + 0.22s cushioned recovery (0.29s total)
    if (this.mode !== 'walk' || !this.grounded || (forward > 0.05 && this._accelRate > 2)) {
      this._stopPlantTimer = 0;
      this._stopPlant = 0;
      this._stopPlantScuffDone = false;
    } else if (this._stopPlantTimer > 0) {
      this._stopPlantTimer = Math.max(0, this._stopPlantTimer - dt);
      if (this._stopPlantTimer > 0) {
        const elapsed = 0.29 - this._stopPlantTimer;
        if (elapsed < 0.07) {
          const u = clamp(elapsed / 0.07, 0, 1);
          this._stopPlant = u * (2 - u);
        } else {
          const r = clamp((elapsed - 0.07) / 0.22, 0, 1);
          this._stopPlant = (1 - r) * (1 - r) * (1 + 2 * r);
        }
        if (!this._stopPlantScuffDone && elapsed >= 0.05) {
          this._stopPlantScuffDone = true;
          this._spawnFootDust(this._stopPlantSide, 0.42, true, false);
          this.audio?.playFootstep?.(false, this.cameraMode === 'firstPerson');
        }
      } else {
        this._stopPlant = 0;
        this._stopPlantScuffDone = false;
      }
    } else {
      this._stopPlant = 0;
    }
    const plantEnv = this._stopPlant;

    // 2. Vertical bob (idle breathing vs stride bounce vs hover), landing hip dip, stop-plant pelvis dip & corner banking roll
    let targetBobY = 0;
    let targetBearRoll = 0;
    const pivotEnv = (this.mode === 'walk' && this.grounded) ? this._pivotEnv : 0;
    const snapEnv = (this.mode === 'walk' && this.grounded) ? this._snapTurnEnv : 0;
    const pivotSlopeRollBrace = -clamp(this._slope.roll, -0.25, 0.25) * 0.22 * pivotEnv;
    const landCrossRollBrace = -clamp(this._landSlopeRoll, -0.25, 0.25) * 0.26 * this._landFlex;
    if (isFlying) {
      const flutterScale = clamp(1 - this._jetpackAirspeedNorm * 1.4, 0, 1);
      targetBobY = Math.sin(t * 5.2) * 0.04 * flutterScale;
      targetBearRoll = 0;
      this._sprintCornerLean += (0 - this._sprintCornerLean) * damp10;
    } else if (isWalking) {
      const bounceAmp = (boost ? 0.11 : 0.07) * strideAmt * (1 + climb * 0.25);
      targetBobY = Math.abs(Math.sin(this.animTime)) * bounceAmp
        + climb * 0.04 - descendAmt * 0.035;
      const strideSway = Math.sin(this.animTime) * 0.042 * strideAmt;
      const sprintTurnScale = clamp((absSpd - 6) / 10, 0, 1);
      const rawSprintLeanIn = sprintTurnScale > 0
        ? clamp(this._yawVel * 0.055 * sprintTurnScale * (boost ? 1.18 : 0.85), -0.14, 0.14)
        : 0;
      this._sprintCornerLean += (rawSprintLeanIn - this._sprintCornerLean) * damp8;
      const cornerBank = clamp(
        this._yawVel * 0.062 * strideAmt
          + this._pivotDir * 0.11 * pivotEnv
          + this._snapTurnDir * 0.055 * snapEnv
          + this._sprintCornerLean
          + pivotSlopeRollBrace,
        -0.28,
        0.28
      );
      targetBearRoll = strideSway + cornerBank + landCrossRollBrace;
    } else if (this.grounded) {
      // Idle breathing bob
      targetBobY = Math.sin(t * 2.3) * 0.012;
      this._sprintCornerLean += (0 - this._sprintCornerLean) * damp10;
      targetBearRoll = Math.sin(t * 1.2) * 0.015
        + this._idleShift * idleBlend
        + this._pivotDir * 0.08 * pivotEnv
        + this._snapTurnDir * 0.06 * snapEnv
        + pivotSlopeRollBrace
        + landCrossRollBrace;
    } else {
      this._sprintCornerLean += (0 - this._sprintCornerLean) * damp10;
    }
    // Keep sneaker soles grounded above y=0 during deep landing knee compression, slope pivot brace & stop-plant pelvis dip
    const landDipGain = 0.060 + 0.022 * landDownhill - 0.018 * landUphill;
    const pivotSlopeDip = pivotEnv * 0.022 * (1 + Math.max(climb, descendAmt) * 0.55);
    targetBobY += -this._landFlex * landDipGain + landRebound * 0.024 - this._pelvisDrop - plantEnv * 0.045 - pivotSlopeDip;
    b.group.position.y += (targetBobY - b.group.position.y) * damp10;
    b.group.rotation.z += (targetBearRoll - b.group.rotation.z) * damp8;

    // Speed-coupled forward torso lean, acceleration surge lean, slope-aware landing crouch & Libe Slope posture
    let targetSprintLean = 0;
    if (this.mode === 'walk' && this.grounded) {
      const speedLean = forward > 0.05
        ? -(boost ? 0.16 : 0.055) * clamp(absSpd / (boost ? 18 : 12), 0, 1)
          * (1 - climb * 0.4 - descendAmt * 0.75)
        : 0;
      const surgeLean = clamp(-this._accelRate * 0.0022, -0.075, 0.055);
      // Downhill landing counters uphill (+rotX); uphill landing leans into the climb (-rotX)
      const landSlopeLean = this._landFlex * (0.22 * landDownhill - 0.12 * landUphill);
      targetSprintLean = clamp(
        speedLean + surgeLean - this._landFlex * 0.14 + landSlopeLean + landRebound * (0.11 + 0.06 * this._landImpact) + plantEnv * 0.09,
        -0.38,
        0.28
      );
    } else if (this.mode === 'walk' && !this.grounded) {
      const airCarrySpd = Math.max(absSpd, Math.abs(this._jumpCarrySpeed));
      const airCarryNorm = clamp((airCarrySpd - 4) / 14, 0, 1);
      const airDir = this._jumpCarrySpeed !== 0 ? Math.sign(this._jumpCarrySpeed) : (this.speed < 0 ? -1 : 1);
      const launchPitch = clamp(this.vy / 12, -0.45, 1) * 0.085 * airCarryNorm;
      const sprintJumpLean = 0.145 * airCarryNorm;
      targetSprintLean = clamp(-airDir * (sprintJumpLean + launchPitch), -0.26, 0.22);
    }
    // Cancel the root's terrain tilt, then lean uphill: into a climb, or back to brace a descent
    const leanGain = travelDir > 0 ? 1 : 0.5;
    const targetSlopePosture = (this.mode === 'walk' && this.grounded)
      ? -this._pitch + travelDir * leanGain * (descendAmt * 0.14 - climb * 0.24)
      : 0;
    this._sprintLean += (targetSprintLean - this._sprintLean) * damp8;
    this._slopePosture += (targetSlopePosture - this._slopePosture) * damp8;
    b.group.rotation.x = this._sprintLean + this._slopePosture;

    // Subtle counter-rotating torso yaw twist opposite hip stride + quick-turn & low-speed snap-turn lead-in
    const strideTwist = (isWalking && this._emote.blend < 0.2)
      ? -Math.sin(this.animTime) * (boost ? 0.12 : 0.075) * strideAmt
      : 0;
    const pivotTwist = (pivotEnv > 0 && this._emote.blend < 0.2)
      ? this._pivotDir * 0.26 * pivotEnv
      : 0;
    const snapTwist = (snapEnv > 0 && this._emote.blend < 0.2)
      ? this._snapTurnDir * 0.19 * snapEnv
      : 0;
    const targetTorsoYaw = clamp(strideTwist + pivotTwist + snapTwist, -0.38, 0.38);
    this._torsoYaw += (targetTorsoYaw - this._torsoYaw) * damp10;
    if (b.torso) {
      b.torso.rotation.y = this._torsoYaw;
    }

    // Idle chest breathing with slow 0.11 Hz depth modulation, occasional contented sigh & shoulder rise
    this._breath += ((isIdle ? 1 : 0) - this._breath) * damp6;
    const sighEnv = this._sighEnv * (1 - this._emote.blend);
    const breathDepth = 0.95 + 0.20 * Math.sin(t * Math.PI * 2 * 0.11);
    const breathWave = Math.sin(t * 2.3) * this._breath * (1 + (breathDepth - 1) * idleBlend) * (1 + 0.8 * sighEnv);
    const shoulderLift = breathWave * 0.007 + sighEnv * 0.012;
    if (b.torso) {
      const chest = 1 + (breathWave + sighEnv * 0.45) * 0.014;
      b.torso.scale.set(chest, 1 + (breathWave + sighEnv * 0.45) * 0.004, chest);
    }
    if (b.leftArm) b.leftArm.position.y = this._shoulderBaseY + shoulderLift;
    if (b.rightArm) b.rightArm.position.y = this._shoulderBaseY + shoulderLift;

    // 3. Limbs with articulated knee & elbow sub-pivots
    // Facing -Z: +rotX swings limb forward (-Z), -rotX swings limb backward (+Z).
    // Thus elbow flexion is positive (+rotX) and knee flexion is negative (-rotX).
    const landImpScale = 0.72 + 0.28 * this._landImpact;
    const landSlopeScale = landImpScale * (1 + 0.18 * landDownhill - 0.22 * landUphill);
    const landLeftLead = this._landLeadSide < 0;
    const landLeadHip = 0.56 + 0.14 * landDownhill - 0.06 * landUphill;
    const landTrailHip = 0.46 - 0.08 * landDownhill - 0.04 * landUphill;
    const landLeadKnee = 0.96 + 0.16 * landDownhill - 0.14 * landUphill;
    const landTrailKnee = 0.84 + 0.04 * landDownhill - 0.12 * landUphill;
    const landHipL = this._landFlex * (landLeftLead ? landLeadHip : landTrailHip) * landSlopeScale;
    const landHipR = this._landFlex * (landLeftLead ? landTrailHip : landLeadHip) * landSlopeScale;
    const landKneeL = this._landFlex * (landLeftLead ? landLeadKnee : landTrailKnee) * landSlopeScale;
    const landKneeR = this._landFlex * (landLeftLead ? landTrailKnee : landLeadKnee) * landSlopeScale;
    const landElbow = Math.max(0, this._landFlex * (0.34 + 0.12 * this._landImpact) - landRebound * 0.08);
    let targetLeftKnee = -landKneeL;
    let targetRightKnee = -landKneeR;
    let targetLeftElbow = 0.12 + landElbow;
    let targetRightElbow = 0.12 + landElbow;

    if (isFlying) {
      const dive = this._jetpackDive;
      const flutterScale = clamp(1 - this._jetpackAirspeedNorm * 1.4, 0, 1);
      const hoverFlutter = Math.sin(t * 8.5) * 0.06 * flutterScale;
      const legFlutter = Math.sin(t * 6.5) * 0.08 * flutterScale;
      const baseArmSweep = 0.45 + Math.abs(forward) * (boost ? 0.22 : 0.12);
      const armSweep = baseArmSweep + (-0.95 - baseArmSweep) * dive;
      const baseArmFlare = 0.32 + Math.abs(forward) * 0.08;
      const armFlare = baseArmFlare + (0.20 - baseArmFlare) * dive;
      if (b.leftArm) {
        b.leftArm.rotation.x += (armSweep + hoverFlutter - b.leftArm.rotation.x) * damp8;
        b.leftArm.rotation.z += (-armFlare - b.leftArm.rotation.z) * damp8;
      }
      if (b.rightArm) {
        b.rightArm.rotation.x += (armSweep - hoverFlutter - b.rightArm.rotation.x) * damp8;
        b.rightArm.rotation.z += (armFlare - b.rightArm.rotation.z) * damp8;
      }
      const leftLegTarget = (0.28 + legFlutter) * (1 - dive) - 0.36 * dive;
      const rightLegTarget = (0.24 - legFlutter) * (1 - dive) - 0.42 * dive;
      if (b.leftLeg) {
        b.leftLeg.rotation.x += (leftLegTarget - b.leftLeg.rotation.x) * damp8;
      }
      if (b.rightLeg) {
        b.rightLeg.rotation.x += (rightLegTarget - b.rightLeg.rotation.x) * damp8;
      }
      targetLeftKnee = -0.20 + (-0.04 - (-0.20)) * dive;
      targetRightKnee = -0.26 + (-0.04 - (-0.26)) * dive;
      targetLeftElbow = 0.20 + (0.08 - 0.20) * dive;
      targetRightElbow = 0.20 + (0.08 - 0.20) * dive;
    } else if (!this.grounded) {
      // Airborne walk jump: blend takeoff -> buoyant mid-air apex tuck -> landing leg-reach
      const reach = clamp((4 - this.vy) / 10, 0, 1);
      const baseArmRx = -0.45 + (0.24 - (-0.45)) * reach;
      const baseArmRz = 0.22 + (0.36 - 0.22) * reach;
      const armRx = clamp(baseArmRx + (-0.82 - baseArmRx) * jumpApex, -1.2, 0.6);
      const armRz = clamp(baseArmRz + (0.44 - baseArmRz) * jumpApex, 0.1, 0.65);
      if (b.leftArm) {
        b.leftArm.rotation.x += (armRx - b.leftArm.rotation.x) * damp8;
        b.leftArm.rotation.z += (-armRz - b.leftArm.rotation.z) * damp8;
      }
      if (b.rightArm) {
        b.rightArm.rotation.x += (armRx - b.rightArm.rotation.x) * damp8;
        b.rightArm.rotation.z += (armRz - b.rightArm.rotation.z) * damp8;
      }
      const baseLeftLegRx = 0.35 + (0.20 - 0.35) * reach;
      const baseRightLegRx = -0.28 + (0.14 - (-0.28)) * reach;
      const leftLegRx = clamp(baseLeftLegRx + (0.48 - baseLeftLegRx) * jumpApex, -0.8, 0.9);
      const rightLegRx = clamp(baseRightLegRx + (0.28 - baseRightLegRx) * jumpApex, -0.8, 0.9);
      if (b.leftLeg) b.leftLeg.rotation.x += (leftLegRx - b.leftLeg.rotation.x) * damp8;
      if (b.rightLeg) b.rightLeg.rotation.x += (rightLegRx - b.rightLeg.rotation.x) * damp8;
      const baseLeftKnee = -0.45 + (-0.10 - (-0.45)) * reach;
      const baseRightKnee = -0.65 + (-0.14 - (-0.65)) * reach;
      targetLeftKnee = baseLeftKnee + (-0.78 - baseLeftKnee) * jumpApex;
      targetRightKnee = baseRightKnee + (-0.92 - baseRightKnee) * jumpApex;
      const baseElbow = 0.52 + (0.26 - 0.52) * reach;
      targetLeftElbow = baseElbow + (0.46 - baseElbow) * jumpApex;
      targetRightElbow = baseElbow + (0.46 - baseElbow) * jumpApex;
    } else {
      // Grounded walk / sprint / idle
      const swing = Math.min(1, absSpd / 8) * (boost ? 0.92 : 0.70);
      const s = Math.sin(this.animTime);
      // Positive while the left leg recovers through the air (phase-led to offset knee damping)
      const leftLift = -Math.cos(this.animTime + 0.35) * travelDir;
      const legSwing = swing * (1 - climb * 0.14 - descendAmt * 0.12);
      const armDrive = climb * 0.20
        - this._landFlex * (0.18 + 0.10 * this._landImpact)
        + landRebound * (0.16 + 0.08 * this._landImpact);
      const idleArm = isWalking ? 0 : Math.sin(t * 2.3) * 0.03;
      const flare = (isWalking ? 0.08 + (boost ? 0.06 : 0) : 0.04)
        + this._landFlex * (0.20 + 0.12 * this._landImpact)
        + landRebound * 0.08
        + descendAmt * 0.13;
      const plantFlareL = plantEnv > 0 ? (this._stopPlantSide < 0 ? 0.18 : 0.11) * plantEnv : 0;
      const plantFlareR = plantEnv > 0 ? (this._stopPlantSide >= 0 ? 0.18 : 0.11) * plantEnv : 0;
      const climbThigh = climb * 0.26 * strideAmt;
      if (b.leftArm) {
        b.leftArm.rotation.x = s * swing + idleArm + armDrive;
        b.leftArm.rotation.z += (-(flare + plantFlareL) - b.leftArm.rotation.z) * damp8;
      }
      if (b.rightArm) {
        b.rightArm.rotation.x = -s * swing + idleArm + armDrive;
        b.rightArm.rotation.z += ((flare + plantFlareR) - b.rightArm.rotation.z) * damp8;
      }
      if (b.leftLeg) {
        b.leftLeg.rotation.x = clamp(-s * legSwing + landHipL + descendAmt * 0.14 + Math.max(0, leftLift) * climbThigh + hipLiftL, -1.25, 1.35);
      }
      if (b.rightLeg) {
        b.rightLeg.rotation.x = clamp(s * legSwing + landHipR + descendAmt * 0.14 + Math.max(0, -leftLift) * climbThigh + hipLiftR, -1.25, 1.35);
      }

      if (isWalking) {
        const kneeSwingAmp = (boost ? 0.88 : 0.56) * (1 + climb * 0.28);
        const descendKnee = descendAmt * 0.26 * strideAmt;
        targetLeftKnee = -((Math.max(0, leftLift) * kneeSwingAmp + Math.max(0, -s) * 0.15) * strideAmt) - landKneeL - descendKnee;
        targetRightKnee = -((Math.max(0, -leftLift) * kneeSwingAmp + Math.max(0, s) * 0.15) * strideAmt) - landKneeR - descendKnee;

        // Relaxed sway at walk (15-30 deg), athletic 45-70 deg pump on sprint
        const sprintBlend = boost ? clamp((absSpd - 8) / 10, 0, 1) : 0;
        const baseElbow = 0.18 + strideAmt * 0.18 + sprintBlend * 0.68 + climb * 0.18;
        const pumpAmp = 0.14 + sprintBlend * 0.24;
        targetLeftElbow = baseElbow + Math.max(0, s) * pumpAmp * strideAmt + landElbow;
        targetRightElbow = baseElbow + Math.max(0, -s) * pumpAmp * strideAmt + landElbow;
      }

      // Uneven footing: the higher foot folds hip & knee so its sole stays under the hip
      targetLeftKnee -= hipLiftL * 1.74;
      targetRightKnee -= hipLiftR * 1.74;

      // Crisp deceleration foot-plant: lead-leg forward brace + knee absorption + trailing-leg cushion + opposite arm counterbalance
      if (plantEnv > 0) {
        const leftLeads = this._stopPlantSide < 0;
        if (leftLeads) {
          if (b.leftLeg) b.leftLeg.rotation.x = clamp(b.leftLeg.rotation.x + 0.34 * plantEnv, -1.25, 1.35);
          if (b.rightLeg) b.rightLeg.rotation.x = clamp(b.rightLeg.rotation.x - 0.11 * plantEnv, -1.25, 1.35);
          targetLeftKnee -= 0.40 * plantEnv;
          targetRightKnee -= 0.22 * plantEnv;
          if (b.rightArm) b.rightArm.rotation.x = clamp(b.rightArm.rotation.x + 0.40 * plantEnv, -1.35, 1.35);
          if (b.leftArm) b.leftArm.rotation.x = clamp(b.leftArm.rotation.x - 0.28 * plantEnv, -1.35, 1.35);
          targetRightElbow += 0.34 * plantEnv;
          targetLeftElbow += 0.14 * plantEnv;
        } else {
          if (b.rightLeg) b.rightLeg.rotation.x = clamp(b.rightLeg.rotation.x + 0.34 * plantEnv, -1.25, 1.35);
          if (b.leftLeg) b.leftLeg.rotation.x = clamp(b.leftLeg.rotation.x - 0.11 * plantEnv, -1.25, 1.35);
          targetRightKnee -= 0.40 * plantEnv;
          targetLeftKnee -= 0.22 * plantEnv;
          if (b.leftArm) b.leftArm.rotation.x = clamp(b.leftArm.rotation.x + 0.40 * plantEnv, -1.35, 1.35);
          if (b.rightArm) b.rightArm.rotation.x = clamp(b.rightArm.rotation.x - 0.28 * plantEnv, -1.35, 1.35);
          targetLeftElbow += 0.34 * plantEnv;
          targetRightElbow += 0.14 * plantEnv;
        }
      }
      // Nimble low-speed snap-turn pivot step: outside foot lifts & steps while inside foot pivots
      if (snapEnv > 0) {
        const rightSteps = this._snapTurnDir > 0;
        if (rightSteps) {
          if (b.rightLeg) b.rightLeg.rotation.x = clamp(b.rightLeg.rotation.x + 0.16 * snapEnv, -1.25, 1.35);
          targetRightKnee -= 0.28 * snapEnv;
        } else {
          if (b.leftLeg) b.leftLeg.rotation.x = clamp(b.leftLeg.rotation.x + 0.16 * snapEnv, -1.25, 1.35);
          targetLeftKnee -= 0.28 * snapEnv;
        }
      }
    }

    targetLeftKnee = clamp(targetLeftKnee, -1.55, 0.1);
    targetRightKnee = clamp(targetRightKnee, -1.55, 0.1);
    if (b.leftKnee) b.leftKnee.rotation.x += (targetLeftKnee - b.leftKnee.rotation.x) * damp12;
    if (b.rightKnee) b.rightKnee.rotation.x += (targetRightKnee - b.rightKnee.rotation.x) * damp12;
    if (b.leftFoot && b.rightFoot) {
      // Ankles level the sneakers against the leg fold & landing crouch, then tilt onto local grade (+ heel-dig on stop plant & pivot twist)
      const planted = this.mode === 'walk' && this.grounded;
      const gradeX = planted ? clamp(this._slope.pitch * 0.7, -0.26, 0.26) : 0;
      const gradeZ = planted ? clamp((this._slope.roll - this._roll) * 0.6, -0.16, 0.16) : 0;
      const heelDigL = (planted && plantEnv > 0 && this._stopPlantSide < 0) ? 0.26 * plantEnv : 0;
      const heelDigR = (planted && plantEnv > 0 && this._stopPlantSide >= 0) ? 0.26 * plantEnv : 0;
      const landBraceL = (planted && landLeftLead && landDownhill > 0) ? 0.14 * landDownhill * this._landFlex : 0;
      const landBraceR = (planted && !landLeftLead && landDownhill > 0) ? 0.14 * landDownhill * this._landFlex : 0;
      const snapAnkleL = (planted && snapEnv > 0 && this._snapTurnDir < 0) ? 0.11 * snapEnv : 0;
      const snapAnkleR = (planted && snapEnv > 0 && this._snapTurnDir > 0) ? 0.11 * snapEnv : 0;
      const landAnkleL = planted ? (landKneeL - landHipL + this._landFlex * 0.12 + landBraceL) : 0;
      const landAnkleR = planted ? (landKneeR - landHipR + this._landFlex * 0.12 + landBraceR) : 0;
      const apexToeL = -0.22 * jumpApex;
      const apexToeR = -0.26 * jumpApex;
      const targetFootXL = clamp((planted ? hipLiftL * 0.74 : 0) + gradeX + heelDigL + landAnkleL + snapAnkleL + apexToeL, -0.55, 0.72);
      const targetFootXR = clamp((planted ? hipLiftR * 0.74 : 0) + gradeX + heelDigR + landAnkleR + snapAnkleR + apexToeR, -0.55, 0.72);
      const snapYawL = (planted && snapEnv > 0)
        ? (this._snapTurnDir < 0 ? this._snapTurnDir * 0.22 : -this._snapTurnDir * 0.12) * snapEnv
        : 0;
      const snapYawR = (planted && snapEnv > 0)
        ? (this._snapTurnDir > 0 ? this._snapTurnDir * 0.22 : -this._snapTurnDir * 0.12) * snapEnv
        : 0;
      const pivotYawL = (planted && pivotEnv > 0) ? this._pivotDir * 0.14 * pivotEnv : 0;
      const pivotYawR = (planted && pivotEnv > 0) ? this._pivotDir * 0.14 * pivotEnv : 0;
      const maxFootYawL = b.leftFoot.userData?.anklePivot?.maxYaw ?? 0.28;
      const maxFootYawR = b.rightFoot.userData?.anklePivot?.maxYaw ?? 0.28;
      const targetFootYL = clamp(snapYawL + pivotYawL, -maxFootYawL, maxFootYawL);
      const targetFootYR = clamp(snapYawR + pivotYawR, -maxFootYawR, maxFootYawR);
      b.leftFoot.rotation.x += (targetFootXL - b.leftFoot.rotation.x) * damp12;
      b.rightFoot.rotation.x += (targetFootXR - b.rightFoot.rotation.x) * damp12;
      b.leftFoot.rotation.y += (targetFootYL - b.leftFoot.rotation.y) * damp12;
      b.rightFoot.rotation.y += (targetFootYR - b.rightFoot.rotation.y) * damp12;
      b.leftFoot.rotation.z += (gradeZ - b.leftFoot.rotation.z) * damp12;
      b.rightFoot.rotation.z += (gradeZ - b.rightFoot.rotation.z) * damp12;
    }
    if (b.leftElbow) b.leftElbow.rotation.x += (targetLeftElbow - b.leftElbow.rotation.x) * damp12;
    if (b.rightElbow) b.rightElbow.rotation.x += (targetRightElbow - b.rightElbow.rotation.x) * damp12;

    // 4. Expressive head look-into-turn & pitch
    if (b.head) {
      // Turn input leads immediately; the smoothed yaw velocity carries the look through the arc
      const idleHeadYaw = (Math.sin(t * 0.43) * 0.11 + Math.sin(t * 1.15) * 0.04) * this._breath * (1 - idleBlend * 0.75);
      const targetHeadYaw = clamp(turn * 0.27 + this._yawVel * 0.075, -0.52, 0.52) + idleHeadYaw;
      let targetHeadPitch = 0;
      if (isFlying) {
        targetHeadPitch = clamp(this.vy * 0.015, -0.22, 0.28);
      } else if (isWalking) {
        targetHeadPitch = -Math.abs(Math.sin(this.animTime)) * 0.05
          + travelDir * (climb * 0.36 - descendAmt * 0.20);
      } else {
        targetHeadPitch = Math.sin(t * 2.3 - 0.5) * 0.025;
      }
      targetHeadPitch = clamp(
        targetHeadPitch
          + jumpApex * 0.10
          - this._landFlex * (0.16 + 0.14 * this._landImpact)
          + landRebound * (0.11 + 0.07 * this._landImpact),
        -0.48,
        0.48
      );
      this._headYaw += (targetHeadYaw - this._headYaw) * damp10;
      this._headPitch += (targetHeadPitch - this._headPitch) * damp8;
      b.head.rotation.y = this._headYaw + this._idleLookYaw * idleBlend;
      b.head.rotation.x = this._headPitch + this._idleLookPitch * idleBlend + breathWave * 0.012 * idleBlend;
      b.head.rotation.z += (this._idleLookTilt * idleBlend - b.head.rotation.z) * damp8;
    }

    // 4b. Interactive mascot emotes ('wave' & 'cheer') blended smoothly over base pose
    const em = this._emote;
    let emoteName = em.active;
    if (emoteName) {
      em.elapsed += dt;
      if (em.elapsed >= em.duration) {
        em.active = null;
        emoteName = null;
      }
    }
    if (emoteName) {
      const fadeIn = clamp(em.elapsed / 0.18, 0, 1);
      const fadeOut = clamp((em.duration - em.elapsed) / 0.25, 0, 1);
      const targetBlend = Math.min(fadeIn, fadeOut);
      em.blend += (targetBlend - em.blend) * (1 - Math.exp(-18 * dt));
    } else if (em.blend > 0.001) {
      em.blend = Math.max(0, em.blend - dt / 0.25);
    } else {
      em.blend = 0;
    }

    const w = em.blend;
    const poseName = emoteName || em.lastName;
    if (w > 0.001 && poseName === 'wave') {
      const waveRx = -2.65;
      const waveRz = 0.35 + Math.sin(t * 14) * 0.32;
      if (b.rightArm) {
        b.rightArm.rotation.x += (waveRx - b.rightArm.rotation.x) * w;
        b.rightArm.rotation.z += (waveRz - b.rightArm.rotation.z) * w;
      }
      if (b.rightElbow) {
        b.rightElbow.rotation.x += ((0.22 + Math.sin(t * 14) * 0.12) - b.rightElbow.rotation.x) * w;
      }
      if (b.head) {
        b.head.rotation.z += (0.16 * w - b.head.rotation.z) * damp10;
        b.head.rotation.y += (-0.18 * w);
      }
      b.group.rotation.z += Math.sin(t * 7) * 0.055 * w;
      this._earBounce = Math.max(this._earBounce, 0.55 * w);
    } else if (w > 0.001 && poseName === 'cheer') {
      const bounce = Math.sin(t * 16) * 0.08;
      const cheerRx = -2.75 + bounce;
      if (b.leftArm) {
        b.leftArm.rotation.x += (cheerRx - b.leftArm.rotation.x) * w;
        b.leftArm.rotation.z += (-0.42 - bounce * 0.5 - b.leftArm.rotation.z) * w;
      }
      if (b.rightArm) {
        b.rightArm.rotation.x += (cheerRx - b.rightArm.rotation.x) * w;
        b.rightArm.rotation.z += (0.42 + bounce * 0.5 - b.rightArm.rotation.z) * w;
      }
      if (b.leftElbow) b.leftElbow.rotation.x += (0.24 - b.leftElbow.rotation.x) * w;
      if (b.rightElbow) b.rightElbow.rotation.x += (0.24 - b.rightElbow.rotation.x) * w;
      if (b.head) {
        b.head.rotation.x += (-0.16 * w);
      }
      this._earBounce = Math.max(this._earBounce, 0.7 * w);
    }

    // Ambient wind strength derived safely from weather state
    const weatherObj = typeof window !== 'undefined' ? window.__CORNELL__?.weather : null;
    const wPreset = weatherObj?.weather || 'clear';
    const baseAmbientWind = wPreset === 'rain' ? 0.42
      : (wPreset === 'winter' ? 0.30 : (wPreset === 'autumn' ? 0.24 : 0.12));
    const ambientWind = baseAmbientWind * (0.65 + 0.35 * Math.sin(t * 0.9 + 0.4));
    const windGust = Math.sin(t * 2.1) * 0.6 + Math.sin(t * 3.7 + 1.1) * 0.4;

    // 5. Ear perk, base-pivot spring lag on turns/jumps/landings & wind
    this._earBounce *= Math.exp(-7 * dt);
    const earSdt = Math.min(dt, 0.05);
    const targetEarSwayZ = clamp(
      -this._yawVel * 0.11 - turn * 0.09 + ambientWind * windGust * 0.14,
      -0.28,
      0.28
    );
    const earForce = (targetEarSwayZ - this._earSwayZ) * 92 - this._earSwayVel * 11.5;
    this._earSwayVel += earForce * earSdt;
    this._earSwayZ = clamp(this._earSwayZ + this._earSwayVel * earSdt, -0.34, 0.34);

    const earPitchLag = clamp(
      (absSpd / 28) * 0.16 - clamp(this.vy * 0.018, -0.22, 0.22) + this._landFlex * 0.28 - landRebound * 0.12 + ambientWind * 0.09,
      -0.26,
      0.34
    );
    const sprintPerk = (isWalking && boost) ? 0.06 : 0;
    const twitchEnv = this._earTwitchEnv * idleBlend;
    const earBreathDroop = -breathWave * 0.02 * idleBlend;
    for (let i = 0; i < this._bearEars.length; i++) {
      const e = this._bearEars[i];
      // The ear on the side being looked at perks up while the other relaxes
      const glanceSide = clamp(-this._idleLookYaw * 3, -1, 1) * e.side;
      const curiousEar = this._idleCurious * idleBlend * (0.45 + glanceSide * 0.55);
      const sideWave = Math.sin(t * 11 + e.side * 1.2) * (isWalking ? 0.012 : 0.004);
      const earTwitch = (e.side === this._earTwitchSide) ? twitchEnv : 0;
      const perk = this._earBounce * 0.03 + sprintPerk * 0.25 + earTwitch * 0.018;
      e.mesh.position.y = e.baseY + perk + sideWave;
      e.mesh.scale.y = e.baseScaleY * (1 + this._earBounce * 0.14 + sprintPerk);
      if (e.isPivot) {
        const jumpSplay = clamp(-this.vy * 0.014, -0.16, 0.18) + this._landFlex * 0.22;
        e.mesh.rotation.z = this._earSwayZ
          + e.side * (jumpSplay - this._earBounce * 0.12 - curiousEar * 0.10 + earTwitch * 0.32 + earBreathDroop);
        e.mesh.rotation.x = earPitchLag
          + Math.sin(t * 8.5 + e.side * 1.1) * (0.02 + ambientWind * 0.05)
          - curiousEar * 0.07
          + earTwitch * 0.12;
      }
    }

    // 6. Fluttering Cornell scarf tail with vy lift, ambient wind & secondary tip phase lag
    if (this._scarfTail && this._scarfTailTip) {
      const moveWind = clamp((absSpd + (isFlying ? 18 : 0)) / 36, 0, 1.35);
      const windStrength = clamp(moveWind + ambientWind * 0.65, 0, 1.45);
      const rippleFreq = 5.5 + windStrength * 14;
      const vyLift = clamp(-this.vy * 0.042, -0.35, 0.52);
      const targetLagX = clamp(0.12 + windStrength * 0.90 + vyLift + this._landFlex * 0.22 - landRebound * 0.14, -0.18, 1.45);
      const targetLagZ = clamp(-turn * 0.30 - this._yawVel * 0.08 + ambientWind * windGust * 0.28, -0.58, 0.58);
      this._scarfLagX += (targetLagX - this._scarfLagX) * damp8;
      this._scarfLagZ += (targetLagZ - this._scarfLagZ) * damp8;
      const wave1 = Math.sin(t * rippleFreq) * (0.04 + windStrength * 0.16);
      const wave2 = Math.sin(t * rippleFreq - 1.45) * (0.06 + windStrength * 0.25);
      const tipLatWave = Math.cos(t * (rippleFreq * 0.72) - 1.1) * (0.04 + windStrength * 0.14);
      this._scarfTail.rotation.x += (this._scarfLagX + wave1 - this._scarfTail.rotation.x) * damp10;
      this._scarfTail.rotation.z += (this._scarfLagZ + Math.cos(t * (rippleFreq * 0.7)) * 0.08 * windStrength - this._scarfTail.rotation.z) * damp8;
      this._scarfTailTip.rotation.x = wave2 + windStrength * 0.20 + vyLift * 0.35;
      this._scarfTailTip.rotation.z = this._scarfLagZ * 0.38 + tipLatWave;
    }

    // 6b. Subtle winter beanie pom-pom bounce & wind sway
    if (this._beaniePom && this.outfit === 'winter') {
      const pomBounce = Math.abs(Math.sin(this.animTime * 2)) * (isWalking ? 0.014 : 0)
        + this._earBounce * 0.018
        - this._landFlex * 0.015;
      const pomSwayX = clamp(-this._earSwayZ * 0.07 + ambientWind * windGust * 0.014, -0.028, 0.028);
      const pomSwayZ = clamp((absSpd / 30) * 0.024 + ambientWind * 0.012, -0.02, 0.036);
      this._beaniePom.position.x = pomSwayX;
      this._beaniePom.position.y = this._beaniePomBaseY + pomBounce;
      this._beaniePom.position.z = pomSwayZ;
    }

    // 7. Graduation mortarboard tassel sway with damped pendulum inertia
    if (this._gradTasselPivot && this.outfit === 'grad') {
      const tasselSdt = Math.min(dt, 0.05);
      const wind = clamp((absSpd + (isFlying ? 16 : 0)) / 32 + ambientWind * 0.65, 0, 1.35);
      const targetRz = clamp(
        -turn * 0.42 - this._yawVel * 0.10 + ambientWind * windGust * 0.24 + Math.sin(t * (4.5 + wind * 8)) * (0.07 + wind * 0.20),
        -0.72,
        0.72
      );
      const targetRx = clamp(
        0.08 + wind * 0.50 + clamp(-this.vy * 0.025, -0.25, 0.35) + Math.cos(t * (5.2 + wind * 7)) * (0.05 + wind * 0.14),
        -0.32,
        0.88
      );
      const tzForce = (targetRz - this._gradTasselPivot.rotation.z) * 58 - this._tasselVelZ * 7.8;
      this._tasselVelZ += tzForce * tasselSdt;
      this._gradTasselPivot.rotation.z = clamp(this._gradTasselPivot.rotation.z + this._tasselVelZ * tasselSdt, -0.78, 0.78);

      const txForce = (targetRx - this._gradTasselPivot.rotation.x) * 52 - this._tasselVelX * 7.4;
      this._tasselVelX += txForce * tasselSdt;
      this._gradTasselPivot.rotation.x = clamp(this._gradTasselPivot.rotation.x + this._tasselVelX * tasselSdt, -0.38, 0.92);
    }
  }

  update(dt, t) {
    const cfg = MODE_CONFIG[this.mode];
    const forward = (this.keys.KeyW || this.keys.ArrowUp ? 1 : 0) - (this.keys.KeyS || this.keys.ArrowDown ? 1 : 0);
    const turn = (this.keys.KeyA || this.keys.ArrowLeft ? 1 : 0) - (this.keys.KeyD || this.keys.ArrowRight ? 1 : 0);
    const boost = !!(this.keys.ShiftLeft || this.keys.ShiftRight);
    const jumpUp = !!this.keys.Space;
    const descend = !!(this.keys.KeyC || this.keys.ControlLeft);
    const airBrake = !!this.keys.KeyX;

    // Smooth mouse-drag & Q/E orbit inertia, zoom damping & manual orbit hold timer
    const qOrbit = (this.keys.KeyQ ? 1 : 0) - (this.keys.KeyE ? 1 : 0);
    if (qOrbit !== 0) {
      const targetOrbitVel = qOrbit * 1.9;
      this._camYawVel += (targetOrbitVel - this._camYawVel) * (1 - Math.exp(-12.0 * dt));
      this.camYaw += this._camYawVel * dt;
      this._orbitHoldTimer = 2.2;
      this._autoFollowRamp = 0;
      this._idleOrbitTimer = 0;
      this._idleAutoCenterRamp = 0;
    } else if (!this.dragging) {
      const orbitDecay = Math.exp(-8.5 * dt);
      this._camYawVel *= orbitDecay;
      this._camPitchVel *= orbitDecay;
      if (Math.abs(this._camYawVel) < 0.0005) this._camYawVel = 0;
      if (Math.abs(this._camPitchVel) < 0.0005) this._camPitchVel = 0;
      if (this._camYawVel !== 0) this.camYaw += this._camYawVel * dt;
      if (this._camPitchVel !== 0) {
        if (this.cameraMode === 'firstPerson') {
          this.camPitch = clamp(this.camPitch + this._camPitchVel * dt, -0.78, 0.85);
        } else {
          this.camPitch = clamp(this.camPitch + this._camPitchVel * dt, -0.1, 1.15);
        }
      }
    } else {
      const dragDecay = Math.exp(-16.0 * dt);
      this._camYawVel *= dragDecay;
      this._camPitchVel *= dragDecay;
    }

    const zoomDamp = 1 - Math.exp(-10.5 * dt);
    this.camZoom += (this._targetCamZoom - this.camZoom) * zoomDamp;
    if (Math.abs(this._targetCamZoom - this.camZoom) < 0.0002) {
      this.camZoom = this._targetCamZoom;
    }

    if (this._camPitchBlendTarget !== null && !this.dragging) {
      this.camPitch += (this._camPitchBlendTarget - this.camPitch) * (1 - Math.exp(-12.0 * dt));
      if (Math.abs(this._camPitchBlendTarget - this.camPitch) < 0.001) {
        this.camPitch = this._camPitchBlendTarget;
        this._camPitchBlendTarget = null;
      }
    }

    if (!this.dragging && qOrbit === 0) {
      if (this._orbitHoldTimer > 0) {
        this._orbitHoldTimer = Math.max(0, this._orbitHoldTimer - dt);
        this._autoFollowRamp = 0;
      } else {
        this._autoFollowRamp = Math.min(1, this._autoFollowRamp + dt / 0.8);
      }
    }

    const inPhotoMode = (typeof document !== 'undefined' && !!document.body?.classList?.contains('photo-mode'))
      || (typeof window !== 'undefined' && !!window.__CORNELL__?.hud?.photoMode);
    const isIdleHoriz = Math.abs(this.speed) <= 1.2
      && Math.abs(turn) <= 0.05
      && (this.mode !== 'jetpack' || Math.hypot(this.vel.x, this.vel.z) <= 1.2);
    if (
      this._orbitHoldTimer <= 0
      && !this.dragging
      && qOrbit === 0
      && this.cameraMode !== 'firstPerson'
      && !inPhotoMode
      && isIdleHoriz
    ) {
      this._idleOrbitTimer += dt;
      if (this._idleOrbitTimer >= 4.2) {
        this._idleAutoCenterRamp = Math.min(1, this._idleAutoCenterRamp + dt / 1.6);
        const ramp = this._idleAutoCenterRamp;
        const yawDiff = Math.atan2(Math.sin(this.yaw - this.camYaw), Math.cos(this.yaw - this.camYaw));
        if (Math.abs(yawDiff) <= 0.002) {
          this.camYaw = this.yaw;
          this._camYawVel = 0;
        } else {
          this.camYaw += yawDiff * Math.min(1, dt * 0.65 * ramp);
        }
        if (this._camPitchBlendTarget === null) {
          const pitchDiff = 0.12 - this.camPitch;
          if (Math.abs(pitchDiff) > 0.04) {
            this.camPitch += pitchDiff * Math.min(1, dt * 0.45 * ramp);
          } else if (Math.abs(pitchDiff) <= 0.002) {
            this.camPitch = 0.12;
            this._camPitchVel = 0;
          }
        }
      }
    } else {
      this._idleOrbitTimer = 0;
      this._idleAutoCenterRamp = 0;
    }

    const sdt = Math.min(dt, 0.05);
    const maxSpd = boost ? cfg.sprintSpeed : cfg.maxSpeed;
    const wasGrounded = this.grounded;
    const prevVy = this.vy;
    this._prevSpeed = this.speed;
    this._dustCooldown = Math.max(0, this._dustCooldown - dt);
    this._carExhaustCooldown = Math.max(0, this._carExhaustCooldown - dt);
    this._tcatExhaustCooldown = Math.max(0, this._tcatExhaustCooldown - dt);
    this._coldVaporCooldown = Math.max(0, this._coldVaporCooldown - dt);
    this._airBrakeCooldown = Math.max(0, this._airBrakeCooldown - dt);
    this._sprintBurstCooldown = Math.max(0, this._sprintBurstCooldown - dt);
    this._stopPlantCooldown = Math.max(0, this._stopPlantCooldown - dt);
    this._stopNodCooldown = Math.max(0, this._stopNodCooldown - dt);
    this._pivotCooldown = Math.max(0, this._pivotCooldown - dt);
    this._skidCooldown = Math.max(0, this._skidCooldown - dt);
    this._tireSmokeCooldown = Math.max(0, this._tireSmokeCooldown - dt);
    this._tireSprayCooldown = Math.max(0, this._tireSprayCooldown - dt);
    this._tireDustCooldown = Math.max(0, this._tireDustCooldown - dt);
    if (jumpUp && !this._prevJumpUp) {
      this._jumpBufferTimer = JUMP_BUFFER_TIME[this.mode] || 0.12;
    } else {
      this._jumpBufferTimer = Math.max(0, this._jumpBufferTimer - dt);
    }
    this._prevJumpUp = jumpUp;
    let braking = false;
    let brakingAir = false;
    let driftNorm = 0;

    if (this._emote.active && (boost || jumpUp || descend || Math.abs(this.speed) > 4.5)) {
      this._emote.active = null;
    }

    if (this.mode === 'jetpack') {
      this._coyoteTimer = 0;
      this._jumpBufferTimer = 0;
      this._wasSprinting = false;
      this._driftSlip = 0;
      // Free 3D jetpack flight with hover stabilization, X-key air-brake & ground-effect cushion
      const targetJpYawVel = turn * cfg.turnSpeed;
      this._yawVel += (targetJpYawVel - this._yawVel) * (1 - Math.exp(-(turn !== 0 ? 10.5 : 12.0) * dt));
      if (Math.abs(this._yawVel) < 0.0005 && turn === 0) this._yawVel = 0;
      const dYawJp = this._yawVel * dt;
      this.yaw += dYawJp;
      if (this.cameraMode === 'firstPerson' && Math.abs(turn) > 0.01 && !this.dragging) {
        this.camYaw += dYawJp;
      } else if (
        !this.dragging && !this.keys.KeyQ && !this.keys.KeyE
        && this._orbitHoldTimer <= 0
        && (Math.abs(this.speed) > 1.2 || Math.hypot(this.vel.x, this.vel.z) > 1.2 || Math.abs(turn) > 0.05)
        && this.speed >= -0.4
      ) {
        // Gently align camera behind flying bear with smooth post-hold ramp
        const diff = Math.atan2(Math.sin(this.yaw - this.camYaw), Math.cos(this.yaw - this.camYaw));
        this.camYaw += diff * Math.min(1, dt * 3.2 * this._autoFollowRamp);
      }
      const fwdX = -Math.sin(this.yaw);
      const fwdZ = -Math.cos(this.yaw);

      brakingAir = airBrake && !this.grounded;
      const targetVx = brakingAir ? 0 : fwdX * forward * maxSpd;
      const targetVz = brakingAir ? 0 : fwdZ * forward * maxSpd;
      const stationKeeping = !this.grounded && !jumpUp && !descend && !brakingAir && Math.abs(forward) < 0.05;
      const coastSpd = Math.hypot(this.vel.x, this.vel.z);
      const holdDrag = stationKeeping ? 2.6 * clamp(1 - coastSpd / 6.0, 0, 1) : 0;
      const horizDamp = Math.min(1, dt * (brakingAir ? 12.5 : 5.0 + holdDrag));
      this.vel.x += (targetVx - this.vel.x) * horizDamp;
      this.vel.z += (targetVz - this.vel.z) * horizDamp;
      if (stationKeeping && Math.hypot(this.vel.x, this.vel.z) < 0.06) {
        this.vel.x = 0;
        this.vel.z = 0;
      }

      const curHorizSpd = Math.hypot(this.vel.x, this.vel.z);
      let targetVy = curHorizSpd < 4.5 ? Math.sin(t * 2.6) * 0.18 : 0;
      let thrust = 0.35;
      if (brakingAir) {
        targetVy = 0;
        thrust = 0.72;
      } else if (jumpUp) {
        targetVy = boost ? 28 : 18;
        thrust = 1.0;
      } else if (descend) {
        const powerDive = boost && forward > 0;
        targetVy = powerDive ? -30 : -20;
        thrust = powerDive ? 0.35 : 0.1;
      } else if (Math.abs(forward) > 0.1) {
        targetVy = 0;
        thrust = boost ? 0.95 : 0.65;
      }

      const preGroundY = this.terrain.getHeight(this.pos.x, this.pos.z);
      const preAlt = Math.max(0, this.pos.y - preGroundY);
      const geBobAtten = 0.28 + 0.72 * smoothstep(0.65, 2.5, preAlt);
      const hoverBob = (0.085 * Math.sin(t * 2.05) + 0.025 * Math.sin(t * 3.7 + 1.1)) * geBobAtten;
      const hoverBobVel = (0.085 * 2.05 * Math.cos(t * 2.05) + 0.025 * 3.7 * Math.cos(t * 3.7 + 1.1)) * geBobAtten;
      const minHoverY = preAlt > 0.35 ? preGroundY + 1.26 : preGroundY;
      const canHoldAlt = !this.grounded && !jumpUp && !descend && !brakingAir;
      let targetLockBlend = 0;
      if (canHoldAlt) {
        const vyCapture = smoothstep(5.8, 1.1, Math.abs(this.vy));
        const cruiseCap = stationKeeping ? 1.0 : (boost ? 0.48 : 0.78);
        targetLockBlend = vyCapture * cruiseCap;
        const coastY = clamp(this.pos.y + this.vy / 4.1 - hoverBob, minHoverY, preGroundY + HOVER_CEILING_AGL);
        if (!this._hoverAltSeeded) {
          this._hoverHoldY = coastY;
          this._hoverAltSeeded = true;
        } else if (this._hoverLockBlend < 0.35) {
          const projWeight = clamp(1 - this._hoverLockBlend * 2.5, 0, 1);
          this._hoverHoldY += (coastY - this._hoverHoldY) * projWeight * Math.min(1, dt * 10);
        }
      } else {
        this._hoverAltSeeded = false;
      }
      const lockRate = targetLockBlend > this._hoverLockBlend ? 5.2 : 8.5;
      this._hoverLockBlend += (targetLockBlend - this._hoverLockBlend) * (1 - Math.exp(-lockRate * dt));
      if (this._hoverLockBlend < 0.001 && targetLockBlend === 0) this._hoverLockBlend = 0;
      this._hoverLocked = this._hoverLockBlend > 0.35;

      const jpFlare = (!brakingAir && preAlt < 3.6 && this.vy < -1.2)
        ? smoothstep(3.6, 0.4, preAlt)
        : 0;
      if (wasGrounded && !jumpUp && !descend && Math.abs(forward) < 0.05) {
        // Rest on the ground after landing until thrust is applied again
        this.vy = -0.5;
        this._hoverHoldErr = 0;
        this._hoverLockBlend = 0;
        this._hoverLocked = false;
        this._hoverAltSeeded = false;
      } else {
        const effTargetVy = (descend && jpFlare > 0) ? targetVy * (1 - 0.85 * jpFlare) : targetVy;
        const freeVyNext = this.vy + (effTargetVy - this.vy) * Math.min(1, dt * (brakingAir ? 10.5 : 5.5));
        if (this._hoverLockBlend > 0.001) {
          // Soft-damp 1.26m AGL floor and blend critically damped PD altitude hold smoothly into station-keep or cruise
          if (this._hoverHoldY < minHoverY) {
            this._hoverHoldY += (minHoverY - this._hoverHoldY) * (1 - Math.exp(-6.5 * dt));
          }
          const maxHoldY = preGroundY + HOVER_CEILING_AGL;
          if (this._hoverHoldY > maxHoldY) {
            this._hoverHoldY += (maxHoldY - this._hoverHoldY) * (1 - Math.exp(-8.0 * dt));
          }
          const bobWeight = stationKeeping ? 1.0 : 0.35;
          const holdErr = this._hoverHoldY + hoverBob * bobWeight - this.pos.y;
          this._hoverHoldErr = holdErr * this._hoverLockBlend;
          const pdAcc = clamp(holdErr, -3, 3) * 3.2 + (hoverBobVel * bobWeight - this.vy) * 4.1;
          const pdVyNext = this.vy + pdAcc * sdt;
          this.vy = freeVyNext + (pdVyNext - freeVyNext) * this._hoverLockBlend;
          if (preAlt > 0.25 && preAlt < 1.26 && this.vy < 0) {
            const geCushion = 1 - preAlt / 1.26;
            this.vy *= Math.exp(-4.5 * geCushion * dt);
          }
        } else {
          this._hoverHoldErr = 0;
          this.vy = freeVyNext;
        }
      }

      // Smooth altitude-scaled ground-effect landing flare & forward slope-skim anticipation
      if (jpFlare > 0) {
        const flareTargetVy = -1.6 - 1.2 * (1 - jpFlare);
        const flareRate = (6 + 6 * jpFlare) * (descend ? 0.45 : 1.0);
        this.vy += (flareTargetVy - this.vy) * Math.min(1, dt * flareRate);
        thrust += 0.35 * jpFlare;
      }
      if (!this.grounded && !brakingAir && !descend && preAlt < 4.5 && forward > 0.1) {
        const dirX = curHorizSpd > 0.5 ? this.vel.x / curHorizSpd : fwdX;
        const dirZ = curHorizSpd > 0.5 ? this.vel.z / curHorizSpd : fwdZ;
        const aheadGroundY = this.terrain.getHeight(this.pos.x + dirX * 3.5, this.pos.z + dirZ * 3.5);
        if (aheadGroundY > preGroundY + 0.15) {
          const timeToAhead = 3.5 / Math.max(4.0, curHorizSpd);
          const skimTargetY = aheadGroundY + Math.max(1.25, preAlt * 0.78);
          const skimVy = clamp((skimTargetY - this.pos.y) / Math.max(0.25, timeToAhead), 0, 14);
          if (skimVy > this.vy) {
            const proximity = 1 - clamp(preAlt / 4.5, 0, 1);
            this.vy += (skimVy - this.vy) * Math.min(1, dt * (3.5 + proximity * 5.0));
          }
          if (this._hoverAltSeeded && skimTargetY > this._hoverHoldY) {
            this._hoverHoldY += (skimTargetY - this._hoverHoldY) * Math.min(1, dt * 4.5);
          }
        }
      }

      // Soft altitude ceiling cushion (damps climb above 125m AGL, gentle spring above 140m AGL)
      if (preAlt > 125 && this.vy > 0) {
        const ceilT = clamp((preAlt - 125) / 15, 0, 1);
        this.vy *= Math.max(0, 1 - ceilT * Math.min(1, dt * 8.0));
      }
      if (preAlt > 140) {
        const excess = preAlt - 140;
        this.vy -= Math.min(16, excess * 1.25) * dt;
      }

      if (brakingAir && this._airBrakeCooldown <= 0) {
        this._airBrakeCooldown = 0.5;
        this._spawnDualExhaust(0.145, 0.82, 0.34, 4.2, -2.2, true);
        this._spawnDualExhaust(0.145, 0.82, 0.34, 3.4, -1.8, false);
        this.audio?.playAirBrake?.();
      }

      this.pos.x += this.vel.x * dt;
      this.pos.z += this.vel.z * dt;
      this.pos.y += this.vy * dt;

      const groundY = this.terrain.getHeight(this.pos.x, this.pos.z);
      if (this.pos.y < groundY) {
        this.pos.y = groundY;
        this.vy = 0;
        this.grounded = true;
      } else {
        this.grounded = false;
      }
      // Hard world-Y safety cap (prevents runaway height without gorge-crossing snaps)
      if (this.pos.y > 340) {
        this.pos.y = 340;
        if (this.vy > 0) this.vy = 0;
      }
      if (this.grounded) {
        this._hoverLocked = false;
        this._hoverLockBlend = 0;
        this._hoverAltSeeded = false;
        this._hoverHoldErr = 0;
      }
      this._prevGroundY = groundY;
      this._stepSmoothY *= Math.exp(-15 * dt);
      this._wheelPlaneOffset = 0;
      this.altitude = Math.max(0, this.pos.y - groundY);
      this.speed = Math.hypot(this.vel.x, this.vel.z);
      const rawJpAccel = (this.speed - this._prevSpeed) / Math.max(dt, 0.001);
      this._accelRate += (rawJpAccel - this._accelRate) * (1 - Math.exp(-8.0 * dt));

      const activeThrust = this.grounded && !jumpUp ? 0 : thrust;
      const hovering = !this.grounded && !jumpUp && !descend && !boost && !brakingAir && this.speed < 5;
      this.audio?.setJetpackThrust?.(activeThrust, boost, hovering);

      // Smooth thrust ramp + dynamic dual-nozzle flames & instanced exhaust coupled to hover-to-forward blend
      const bear = this.models.bear;
      const activeFlame = !this.grounded || jumpUp || Math.abs(forward) > 0.1;
      const targetJpBoostGlow = (boost && activeFlame) ? 1 : 0;
      const jpGlowRate = targetJpBoostGlow > this._jpBoostGlow ? 6.5 : 3.2;
      this._jpBoostGlow += (targetJpBoostGlow - this._jpBoostGlow) * (1 - Math.exp(-jpGlowRate * dt));
      if (this._jpBoostGlow < 0.0005 && targetJpBoostGlow === 0) this._jpBoostGlow = 0;
      const jpGlow = this._jpBoostGlow;

      const fwdFlameBoost = this._jetpackForwardBlend * (0.24 + 0.32 * jpGlow);
      const targetFlame = activeFlame
        ? (brakingAir ? 1.38 : 0.80 + thrust * 0.36 + fwdFlameBoost)
        : 0;
      this._flameThrust += (targetFlame - this._flameThrust) * (1 - Math.exp(-14 * dt));

      if (bear.flameL && bear.flameR) {
        const show = this._flameThrust > 0.08;
        bear.flameL.visible = show;
        bear.flameR.visible = show;
        if (show) {
          const flickL = 0.86 + Math.sin(t * 48) * 0.16 + Math.sin(t * 79 + 0.7) * 0.09;
          const flickR = 0.86 + Math.sin(t * 51 + 1.4) * 0.16 + Math.sin(t * 83) * 0.09;
          const diffL = 1 - turn * 0.16;
          const diffR = 1 + turn * 0.16;
          const radScale = 1.0 + this._jetpackForwardBlend * (0.08 + 0.12 * jpGlow);
          bear.flameL.scale.set(radScale, this._flameThrust * flickL * diffL, radScale);
          bear.flameR.scale.set(radScale, this._flameThrust * flickR * diffR, radScale);

          // Multi-harmonic per-layer plasma flicker (core/mid/outer) without allocations
          const boostGain = 0.45 + 0.55 * jpGlow;
          for (let fi = 0; fi < 2; fi++) {
            const fl = fi === 0 ? bear.flameL : bear.flameR;
            const layers = fl.userData?.layers;
            if (!layers) continue;
            const ph = fi * 1.73;
            const core = layers.core;
            const mid = layers.mid;
            const outer = layers.outer;
            if (core) {
              const cRad = 1 + Math.sin(t * 97 + ph) * 0.13 * boostGain;
              const cLen = 1 + Math.sin(t * 131 + ph * 1.4) * 0.15 * boostGain;
              core.scale.set(cRad, cLen, cRad);
              core.material.opacity = clamp(0.92 + Math.sin(t * 113 + ph) * 0.07 + 0.04 * jpGlow, 0.85, 1.0);
            }
            if (mid) {
              const mRad = 1 + Math.sin(t * 61 + ph + 0.9) * 0.16 * boostGain;
              const mLen = 1 + Math.sin(t * 89 + ph + 2.1) * 0.17 * boostGain;
              mid.scale.set(mRad, mLen, mRad);
              const baseMid = mid.userData.baseOpacity ?? 0.78;
              mid.material.opacity = clamp(baseMid * (0.86 + Math.sin(t * 71 + ph) * 0.16 + 0.10 * jpGlow), 0.48, 0.98);
            }
            if (outer) {
              const oRad = 1 + Math.sin(t * 41 + ph + 1.9) * 0.20 * boostGain;
              const oLen = 1 + Math.sin(t * 59 + ph + 0.5) * 0.18 * boostGain;
              outer.scale.set(oRad, oLen, oRad);
              const baseOuter = outer.userData.baseOpacity ?? 0.55;
              outer.material.opacity = clamp(baseOuter * (0.82 + Math.sin(t * 53 + ph + 1.1) * 0.20 + 0.14 * jpGlow), 0.32, 0.82);
            }
          }
        }
      }

      // Smooth nozzle throat heat tint & emissive pulse between warm amber (1.2) and hot orange-gold (2.6 + 73 Hz shimmer)
      const throatMat = bear.materials?.nozzleThroat;
      if (throatMat) {
        const baseThroat = activeFlame ? (1.2 + clamp(thrust, 0, 1) * 0.45) : 1.2;
        const boostThroat = 2.6 + 0.35 * Math.sin(t * 73) * jpGlow;
        const targetThroat = baseThroat + (boostThroat - baseThroat) * jpGlow;
        throatMat.emissiveIntensity += (targetThroat - throatMat.emissiveIntensity) * (1 - Math.exp(-16 * dt));
        this._jpThroatScratch.copy(this._jpThroatIdleColor).lerp(this._jpThroatBoostColor, jpGlow);
        throatMat.color.copy(this._jpThroatScratch);
        this._jpThroatScratch.copy(this._jpThroatIdleEmissive).lerp(this._jpThroatBoostEmissive, jpGlow);
        throatMat.emissive.copy(this._jpThroatScratch);
      }

      // Hover-lock status LED (soft cyan-green lock glow), 3-segment chassis LED progression & pressure-gauge telemetry (0 PointLights)
      const ledTarget = this._hoverLockBlend;
      this._jpHoverLedBlend += (ledTarget - this._jpHoverLedBlend) * (1 - Math.exp(-8.0 * dt));
      if (this._jpHoverLedBlend < 0.001 && ledTarget === 0) this._jpHoverLedBlend = 0;
      if (bear.jpHoverLed?.material) {
        const ledMat = bear.jpHoverLed.material;
        this._jpLedScratch.copy(this._jpLedIdleColor)
          .lerp(this._jpLedBoostColor, jpGlow)
          .lerp(this._jpLedHoverColor, this._jpHoverLedBlend);
        ledMat.color.copy(this._jpLedScratch);
        ledMat.emissive.copy(this._jpLedScratch);
        const lockPulse = 1.45 + Math.sin(t * 3.2) * 0.22 + clamp(this._hoverHoldErr * 0.14, -0.18, 0.18);
        const idleIntensity = (ledMat.userData._baseEmissive ?? 1.4) * (0.95 + 0.40 * jpGlow);
        ledMat.emissiveIntensity = idleIntensity + (lockPulse - idleIntensity) * this._jpHoverLedBlend;
      }
      if (bear.jpLeds?.length) {
        const ledDamp = 1 - Math.exp(-12.0 * dt);
        const thrustNorm = activeFlame ? clamp(thrust, 0, 1) : 0;
        for (let li = 0; li < bear.jpLeds.length; li++) {
          const lm = bear.jpLeds[li]?.material;
          if (!lm) continue;
          const baseEm = lm.userData._baseEmissive ?? 1.5;
          let targetEm = baseEm;
          if (li === 0) {
            const seg0 = activeFlame ? (0.55 + 0.45 * thrustNorm) : 0.35;
            targetEm = baseEm * (0.35 + 0.75 * seg0 + 0.20 * jpGlow);
          } else if (li === 1) {
            const seg1 = clamp(thrustNorm * 0.85 + jpGlow * 0.65, 0, 1);
            targetEm = baseEm * (0.18 + 1.12 * seg1);
          } else {
            const seg2 = clamp((jpGlow - 0.10) / 0.90, 0, 1);
            targetEm = baseEm * (0.12 + 1.55 * seg2 + 0.18 * Math.sin(t * 24) * seg2);
          }
          lm.emissiveIntensity += (targetEm - lm.emissiveIntensity) * ledDamp;
        }
      }
      if (bear.jpNeedles?.length) {
        const needleDamp = 1 - Math.exp(-10.0 * dt);
        const hoverNeedleZ = -0.18 + Math.sin(t * 2.05) * 0.03 * geBobAtten + clamp(this._hoverHoldErr * 0.045, -0.06, 0.06);
        const thrustNeedleZ = -0.55 - clamp(thrust, 0, 1) * (boost ? 0.85 : 0.55) + Math.sin(t * 16) * 0.035 * thrust;
        const baseNeedleZ = thrustNeedleZ + (hoverNeedleZ - thrustNeedleZ) * this._hoverLockBlend;
        for (let ni = 0; ni < bear.jpNeedles.length; ni++) {
          const sgn = ni === 0 ? 1 : -1;
          bear.jpNeedles[ni].rotation.z += (sgn * baseNeedleZ - bear.jpNeedles[ni].rotation.z) * needleDamp;
        }
      } else if (bear.jpNeedle) {
        const hoverNeedleZ = -0.18 + Math.sin(t * 2.05) * 0.03 * geBobAtten + clamp(this._hoverHoldErr * 0.045, -0.06, 0.06);
        const thrustNeedleZ = -0.55 - clamp(thrust, 0, 1) * (boost ? 0.85 : 0.55);
        const targetNeedleZ = thrustNeedleZ + (hoverNeedleZ - thrustNeedleZ) * this._hoverLockBlend;
        bear.jpNeedle.rotation.z += (targetNeedleZ - bear.jpNeedle.rotation.z) * (1 - Math.exp(-10.0 * dt));
      }

      if (activeFlame) {
        this._exhaustAccum += dt * (boost ? 34 : 22);
        while (this._exhaustAccum >= 1) {
          this._exhaustAccum -= 1;
          this._spawnDualExhaust(0.145, 0.82, 0.34, 2.2 + this.speed * 0.12, -3.4, boost);
        }
      } else {
        this._exhaustAccum = 0;
      }

      // Low-altitude jetpack ground-wash dust when hovering/flying close to terrain
      if (this.altitude > 0.15 && this.altitude < 3.5 && this._dustCooldown <= 0) {
        this._dustCooldown = 0.18;
        const proximity = 1 - this.altitude / 3.5;
        this._spawnDustBurst(this.pos.x, groundY, this.pos.z, 4, 1.8 + proximity * 2.2 + jpFlare * 1.2);
      }

      // Dynamic flight pitch (airspeed-coupled critically damped blend), dive leveling, speed-scaled banking roll & wingtip contrail wisps
      const jpHorizSpd = Math.hypot(this.vel.x, this.vel.z);
      const jpAirspeed3D = Math.hypot(this.vel.x, this.vy, this.vel.z);
      const airspeedNorm = clamp(jpAirspeed3D / cfg.sprintSpeed, 0, 1);
      this._jetpackAirspeedNorm = airspeedNorm;
      const orientDamp = 1 - Math.exp(-7.5 * dt);
      if (this.grounded) {
        this._jetpackDive += (0 - this._jetpackDive) * orientDamp;
        this._jetpackForwardBlend += (0 - this._jetpackForwardBlend) * orientDamp;
        if (this._jetpackForwardBlend < 0.0005) this._jetpackForwardBlend = 0;
        this._jetpackPitchVel = 0;
        this._jetpackRollVel = 0;
        this._contrailAccum = 0;
        this._sampleTerrainSlope(this.pos.x, this.pos.z, this.yaw, SLOPE_HALF_SPAN.jetpack);
        this._pitch += (this._slope.pitch * 0.45 - this._pitch) * orientDamp;
        this._roll += (this._slope.roll * 0.35 - this._roll) * orientDamp;
      } else {
        const rawDive = (!brakingAir && descend && forward > 0)
          ? clamp(-this.vy / 20, 0, 1) * airspeedNorm
          : 0;
        this._jetpackDive += (rawDive - this._jetpackDive) * (1 - Math.exp(-8.0 * dt));

        // Smoothstep hover-to-forward blend over horizontal airspeed (zero digital step pop)
        const fwdVel = -Math.sin(this.yaw) * this.vel.x - Math.cos(this.yaw) * this.vel.z;
        const uHoriz = clamp((jpHorizSpd - 1.0) / Math.max(1, cfg.maxSpeed * 0.72), 0, 1);
        const smoothHoriz = uHoriz * uHoriz * (3 - 2 * uHoriz);
        const fwdAlign = jpHorizSpd > 0.5 ? clamp(fwdVel / jpHorizSpd, 0, 1) : 0;
        const stationHoldSuppress = stationKeeping ? this._hoverLockBlend : 0;
        const targetFwdBlend = brakingAir ? 0 : smoothHoriz * fwdAlign * (1 - stationHoldSuppress);
        this._jetpackForwardBlend += (targetFwdBlend - this._jetpackForwardBlend) * (1 - Math.exp(-6.5 * dt));
        if (this._jetpackForwardBlend < 0.0005 && targetFwdBlend === 0) this._jetpackForwardBlend = 0;

        const boostSpdT = boost
          ? clamp((jpHorizSpd - cfg.maxSpeed * 0.55) / Math.max(1, cfg.sprintSpeed - cfg.maxSpeed * 0.55), 0, 1)
          : 0;
        const boostSmooth = boostSpdT * boostSpdT * (3 - 2 * boostSpdT);
        const revT = (forward < 0 && !brakingAir) ? clamp(-fwdVel / Math.max(1, cfg.maxSpeed * 0.5), 0, 1) : 0;
        const revPitch = 0.14 * revT * revT * (3 - 2 * revT);

        const basePitch = -0.22 * this._jetpackForwardBlend
          - 0.14 * boostSmooth * this._jetpackForwardBlend
          + revPitch
          + clamp(this.vy * 0.011, -0.16, 0.22);
        let targetPitch = brakingAir
          ? 0.24
          : (basePitch + (-0.85 - basePitch) * this._jetpackDive);
        if (!brakingAir && this.altitude < 6) {
          const altT = clamp(this.altitude / 6, 0, 1);
          const minAllowedPitch = -0.25 + (-0.85 - (-0.25)) * altT;
          if (targetPitch < minAllowedPitch) targetPitch = minAllowedPitch;
        }
        const cruiseAltFactor = smoothstep(2.2, 9.5, this.altitude);
        const cruiseMaxRoll = clamp(0.20 + 0.42 * airspeedNorm, 0.20, 0.62);
        const maxRoll = 0.14 + (cruiseMaxRoll - 0.14) * cruiseAltFactor;
        const rollAuthority = (0.35 + 0.65 * airspeedNorm) * (0.55 + 0.45 * cruiseAltFactor);
        let targetRoll = clamp(this._yawVel * rollAuthority * 0.24, -maxRoll, maxRoll);
        if (this._hoverLockBlend > 0.001) {
          const swayGain = this._hoverLockBlend * (stationKeeping ? 1.0 : 0.35);
          targetPitch += (Math.sin(t * 1.85 + 0.4) * 0.018 + clamp(this._hoverHoldErr * 0.025, -0.025, 0.025)) * swayGain;
          targetRoll += Math.sin(t * 1.45 + 1.7) * 0.022 * swayGain;
        }
        // Critically damped pitch & roll velocity integration (zero step pop, zero overshoot)
        const jpDt = Math.min(dt, 0.05);
        const jpOmega = 7.2;
        const pitchAcc = (targetPitch - this._pitch) * (jpOmega * jpOmega) - this._jetpackPitchVel * (2 * jpOmega);
        this._jetpackPitchVel += pitchAcc * jpDt;
        this._pitch = clamp(this._pitch + this._jetpackPitchVel * jpDt, -0.95, 0.45);
        const jpRollOmega = 6.2;
        const rollAcc = (targetRoll - this._roll) * (jpRollOmega * jpRollOmega) - this._jetpackRollVel * (2 * jpRollOmega);
        this._jetpackRollVel += rollAcc * jpDt;
        this._roll = clamp(this._roll + this._jetpackRollVel * jpDt, -0.65, 0.65);

        const emitContrail = jpAirspeed3D > 38 || (Math.abs(this._roll) > 0.4 && jpAirspeed3D > 20);
        if (emitContrail) {
          this._contrailAccum += dt * 20;
          while (this._contrailAccum >= 1) {
            this._contrailAccum -= 1;
            this._spawnContrailPair(jpAirspeed3D);
          }
        } else {
          this._contrailAccum = 0;
        }
      }
    } else {
      // Grounded walking / cycling / driving physics with weighted momentum & responsive angular turn-in
      const absSpdPre = Math.abs(this.speed);
      const normSpdPre = clamp(absSpdPre / cfg.sprintSpeed, 0, 1);
      const turnFactor = this.mode === 'walk' ? 1 : (absSpdPre > 0.5 ? Math.sign(this.speed) : 1);

      // Space is the handbrake in the two vehicles that cannot jump
      const hbCfg = HANDBRAKE_CONFIG[this.mode];
      const handbrake = !!hbCfg && jumpUp && this.grounded;

      // Speed-scaled turn authority: nimble low-speed pivot/parking, weighted sweeping arcs at high speed
      let turnAuthority = 1.0;
      let yawInRate = 10.5;
      let yawOutRate = 12.0;
      if (this.mode === 'walk') {
        turnAuthority = 1.10 - 0.26 * normSpdPre;
        yawInRate = 16.0;
        yawOutRate = 19.0;

        // Zero-GC low-speed snap-turn lead-in (idle/slow walk) & moving quick-turn pivot without overshoot
        if (this.grounded) {
          const sharpReverse = this._prevTurn * turn < 0 && Math.abs(turn) > 0.5;
          const rapidEngage = Math.abs(this._prevTurn) < 0.25 && Math.abs(turn) > 0.55;
          if (absSpdPre <= 2.0) {
            if (sharpReverse || rapidEngage) {
              this._snapTurnTimer = 0.14;
              this._snapTurnDir = Math.sign(turn);
            }
          } else if ((sharpReverse || rapidEngage) && this._pivotCooldown <= 0) {
            this._pivotTimer = 0.22;
            this._pivotDir = Math.sign(turn);
            this._pivotCooldown = 0.28;
            if (boost && absSpdPre > 8.5) {
              this._spawnFootDust(this._pivotDir > 0 ? 1 : -1, clamp(absSpdPre / 18, 0.45, 0.85), true, false);
            }
          }
          if (this._snapTurnTimer > 0) {
            if (turn * this._snapTurnDir <= 0 || absSpdPre > 2.4) {
              this._snapTurnTimer = 0;
              this._snapTurnDir = 0;
              this._snapTurnEnv = 0;
            } else {
              this._snapTurnTimer = Math.max(0, this._snapTurnTimer - dt);
              if (this._snapTurnTimer > 0) {
                const snapU = clamp(this._snapTurnTimer / 0.14, 0, 1);
                this._snapTurnEnv = Math.sin(snapU * Math.PI);
                turnAuthority *= 1 + 0.16 * snapU;
                yawInRate += 9.0 * snapU;
              } else {
                this._snapTurnEnv = 0;
              }
            }
          } else {
            this._snapTurnEnv = 0;
          }
          if (this._pivotTimer > 0) {
            if (Math.abs(turn) < 0.15 || turn * this._pivotDir < 0) {
              this._pivotTimer = 0;
              this._pivotEnv = 0;
            } else {
              this._pivotTimer = Math.max(0, this._pivotTimer - dt);
              if (this._pivotTimer > 0) {
                const u = clamp(this._pivotTimer / 0.22, 0, 1);
                this._pivotEnv = Math.sin(u * Math.PI) * (0.65 + 0.35 * u);
                turnAuthority *= 1 + 0.24 * this._pivotEnv;
                yawInRate += 5.5 * this._pivotEnv;
              } else {
                this._pivotEnv = 0;
              }
            }
          } else {
            this._pivotEnv = 0;
          }
          this._prevTurn = turn;
        } else {
          this._snapTurnTimer = 0;
          this._snapTurnDir = 0;
          this._snapTurnEnv = 0;
          this._pivotTimer = 0;
          this._pivotEnv = 0;
          this._prevTurn = 0;
        }
      } else if (this.mode === 'car') {
        const lowGate = 0.38 + 0.62 * clamp(absSpdPre / 2.6, 0, 1);
        turnAuthority = lowGate * (1.04 - 0.38 * normSpdPre);
        yawInRate = 9.0;
        yawOutRate = 11.5;
      } else if (this.mode === 'tcat') {
        const lowGate = 0.32 + 0.68 * clamp(absSpdPre / 3.0, 0, 1);
        turnAuthority = lowGate * (1.0 - 0.36 * normSpdPre);
        yawInRate = 6.5;
        yawOutRate = 8.5;
      } else {
        // bike & dragon
        const lowGate = 0.55 + 0.45 * clamp(absSpdPre / 2.0, 0, 1);
        turnAuthority = lowGate * (1.05 - 0.28 * normSpdPre);
        yawInRate = 10.5;
        yawOutRate = 12.5;
      }

      if (handbrake) turnAuthority *= 1 + (hbCfg.yawGain - 1) * clamp((absSpdPre - 4) / 10, 0, 1);

      const targetYawVel = turn * cfg.turnSpeed * turnAuthority * turnFactor;
      const yawRate = turn !== 0 ? yawInRate : yawOutRate;
      this._yawVel += (targetYawVel - this._yawVel) * (1 - Math.exp(-yawRate * dt));
      if (Math.abs(this._yawVel) < 0.0005 && turn === 0) this._yawVel = 0;
      const dYaw = this._yawVel * dt;
      this.yaw += dYaw;

      if (this.cameraMode === 'firstPerson' && this.mode === 'walk') {
        if (Math.abs(turn) > 0.01 && !this.dragging) {
          this.camYaw += dYaw;
        } else if (Math.abs(forward) > 0.05) {
          const diff = Math.atan2(Math.sin(this.camYaw - this.yaw), Math.cos(this.camYaw - this.yaw));
          this.yaw += diff * Math.min(1, dt * 10.0);
        }
      } else if (this.cameraMode === 'firstPerson' && Math.abs(turn) > 0.01 && !this.dragging) {
        this.camYaw += dYaw;
      } else if (
        !this.dragging && !this.keys.KeyQ && !this.keys.KeyE
        && this._orbitHoldTimer <= 0
        && (Math.abs(this.speed) > 1.2 || Math.abs(turn) > 0.05)
        && this.speed >= -0.4
      ) {
        const diff = Math.atan2(Math.sin(this.yaw - this.camYaw), Math.cos(this.yaw - this.camYaw));
        this.camYaw += diff * Math.min(1, dt * 3.5 * this._autoFollowRamp);
      }

      // Weighted acceleration, natural coasting & snappy counter-steer / active braking curves
      const gradeScale = (this.mode === 'walk' && this.grounded)
        ? clamp(1 - this._slope.pitch * 0.45, 0.84, 1.12)
        : 1.0;
      const isVehicle = this.mode !== 'walk';
      const dirMaxSpd = forward < 0 && isVehicle ? cfg.maxSpeed * REVERSE_SPEED_SCALE[this.mode] : maxSpd;
      let targetSpeed = handbrake ? 0 : forward * dirMaxSpd * gradeScale;
      const isCounterSteer = forward !== 0 && absSpdPre > 0.3 && Math.sign(forward) !== Math.sign(this.speed);
      const inWalkJumpWindow = this.mode === 'walk' && this._jumpBufferTimer > 0 && this._coyoteTimer > 0;
      if (isCounterSteer) {
        this._landCarryTimer = 0;
        this._jumpCarrySpeed = 0;
      }
      const isLandCarryActive = this.mode === 'walk' && this.grounded && this._landCarryTimer > 0
        && !isCounterSteer && this._jumpCarrySpeed !== 0
        && Math.sign(this._jumpCarrySpeed) === Math.sign(this.speed || this._jumpCarrySpeed);
      if (
        this.mode === 'walk' && !this.grounded && !isCounterSteer
        && this._jumpCarrySpeed !== 0
        && Math.sign(this._jumpCarrySpeed) === Math.sign(this.speed || this._jumpCarrySpeed)
        && Math.abs(targetSpeed) < Math.abs(this._jumpCarrySpeed)
      ) {
        targetSpeed = this._jumpCarrySpeed;
      } else if (isLandCarryActive) {
        const u = clamp(this._landCarryTimer / 0.24, 0, 1);
        const landCarryBlend = u * u * (3 - 2 * u);
        const blendedCarry = targetSpeed + (this._jumpCarrySpeed - targetSpeed) * landCarryBlend;
        if (Math.abs(blendedCarry) > Math.abs(targetSpeed)) {
          targetSpeed = blendedCarry;
        }
      }
      let rate;
      if (isCounterSteer) {
        const brakeMult = this.mode === 'walk' ? 2.7
          : (this.mode === 'car' ? 2.3 : (this.mode === 'tcat' ? 1.9 : 2.2));
        rate = cfg.accel * brakeMult;
        if (handbrake) rate = Math.max(rate, hbCfg.decel);
      } else if (inWalkJumpWindow && Math.abs(targetSpeed) < absSpdPre) {
        // Preserve sprint momentum through the 0.15s coyote/jump buffer window
        rate = 0;
      } else if (this.mode === 'walk' && !this.grounded && Math.abs(targetSpeed) < absSpdPre) {
        // Gently ease down to carried air momentum instead of grounded decel bleed
        rate = cfg.accel * 0.25;
      } else if (isLandCarryActive && Math.abs(targetSpeed) < absSpdPre) {
        // Smooth landing stride continuity while carried horizontal speed eases into grounded control
        rate = cfg.accel * 0.45;
      } else if (handbrake) {
        // Steering trades some braking for rear slip so the slide carries through the corner
        rate = hbCfg.decel + (hbCfg.steerDecel - hbCfg.decel) * Math.abs(turn);
      } else if (forward === 0) {
        const coastMult = this.mode === 'walk' ? 1.05
          : (this.mode === 'car' ? 0.36 : (this.mode === 'tcat' ? 0.32 : (this.mode === 'bike' ? 0.42 : 0.40)));
        rate = cfg.accel * (coastMult + normSpdPre * 0.16);
      } else if (Math.abs(targetSpeed) < absSpdPre) {
        // Released sprint/boost while still holding throttle: smooth overrun bleed
        rate = cfg.accel * (this.mode === 'walk' ? 0.95 : 0.62);
      } else {
        // Weighted launch torque ramp from rest + smooth top-end taper
        const spdRatio = clamp(absSpdPre / Math.max(1, dirMaxSpd), 0, 1);
        const minLaunch = this.mode === 'walk' ? 0.72 : (this.mode === 'tcat' ? 0.50 : 0.58);
        const launchRamp = minLaunch + (1 - minLaunch) * clamp(spdRatio / 0.24, 0, 1);
        const topTaper = 1 - 0.22 * spdRatio * spdRatio;
        rate = cfg.accel * launchRamp * topTaper;
      }
      const dv = targetSpeed - this.speed;
      this.speed += Math.sign(dv) * Math.min(Math.abs(dv), rate * dt);
      // Vehicles stop before changing direction instead of braking straight through zero
      if (isVehicle && isCounterSteer && this.speed * this._prevSpeed < 0) this.speed = 0;

      // Subtle controllable drift slip for Roadster (car) and Dragon Rocket in high-speed turns
      const normSpd = clamp(Math.abs(this.speed) / cfg.sprintSpeed, 0, 1);
      if (handbrake && Math.abs(turn) > 0.1 && this.speed > 4) {
        const targetSlip = turn * hbCfg.maxSlip * clamp((this.speed - 4) / 14, 0, 1);
        this._driftSlip += (targetSlip - this._driftSlip) * (1 - Math.exp(-7.5 * dt));
      } else if ((this.mode === 'car' || this.mode === 'dragon') && this.grounded && normSpd > 0.52 && Math.abs(turn) > 0.4 && this.speed > 4) {
        const slipIntensity = clamp((normSpd - 0.52) / 0.48, 0, 1) * Math.abs(turn);
        const maxSlip = this.mode === 'car' ? 0.24 : 0.11;
        const targetSlip = Math.sign(turn) * slipIntensity * maxSlip;
        this._driftSlip += (targetSlip - this._driftSlip) * (1 - Math.exp(-5.5 * dt));
      } else {
        this._driftSlip += (0 - this._driftSlip) * (1 - Math.exp(-(this.mode === 'car' ? 6.0 : 9.0) * dt));
        if (Math.abs(this._driftSlip) < 0.001) this._driftSlip = 0;
      }
      const maxModeSlip = this.mode === 'car' ? 0.24 : 0.11;
      driftNorm = (this.mode === 'car' || this.mode === 'dragon')
        ? clamp(Math.abs(this._driftSlip) / maxModeSlip, 0, 1)
        : 0;

      // Travel direction lags visual heading slightly during drift; sync this.vel for seamless handoff & look-ahead
      const travelYaw = this.yaw - this._driftSlip * 0.72;
      const moveVx = -Math.sin(travelYaw) * this.speed;
      const moveVz = -Math.cos(travelYaw) * this.speed;
      this.pos.x += moveVx * dt;
      this.pos.z += moveVz * dt;
      this.vel.set(moveVx, this.vy, moveVz);

      const groundY = this.terrain.getHeight(this.pos.x, this.pos.z);

      // Rear-wheel tire smoke on skid/drift, pooled surface-tinted dust on hard braking/cornering, weather spray when rolling
      const absSpdNow = Math.abs(this.speed);
      const hbSkid = handbrake ? clamp((absSpdNow - 3) / 14, 0, 1) : 0;
      driftNorm = Math.max(driftNorm, hbSkid * 0.7);
      const hardBraking = isVehicle && this.grounded && absSpdNow > 5
        && (this._accelRate < -14 || (isCounterSteer && absSpdPre > 6));
      const hardCornering = isVehicle && this.grounded && absSpdNow > 7
        && Math.abs(turn) > 0.45 && Math.abs(this._yawVel) > 0.65;
      if (this.grounded && isVehicle && this._tireSmokeCooldown <= 0 && (hbSkid > 0 || driftNorm > 0.22)) {
        this._tireSmokeCooldown = TIRE_FX_INTERVAL;
        this._spawnRearTireFx(Math.max(driftNorm, hbSkid), true);
      } else if ((hardBraking || hardCornering) && this._tireDustCooldown <= 0) {
        this._tireDustCooldown = TIRE_DUST_INTERVAL;
        const brakeInt = hardBraking
          ? clamp(Math.max((-this._accelRate - 14) / 22, isCounterSteer ? (absSpdPre - 6) / 14 : 0), 0.2, 1)
          : 0;
        const cornerInt = hardCornering
          ? clamp(((absSpdNow - 7) / 18) * 0.55 + ((Math.abs(this._yawVel) - 0.65) / 1.4) * 0.45, 0.2, 1)
          : 0;
        this._spawnRearTireFx(clamp(Math.max(brakeInt, cornerInt), 0.2, 1), false, true);
      } else if (this.grounded && isVehicle && absSpdNow > 8 && this._tireSprayCooldown <= 0) {
        this._tireSprayCooldown = TIRE_FX_INTERVAL;
        const surface = this._surfaceCondition();
        if (surface === 'rain' || surface === 'snow') {
          this._spawnRearTireFx(clamp((absSpdNow - 8) / 32, 0.15, 1), false);
        }
      }

      // Walk-mode skid puff from both sneakers on a hard reversal
      if (!isVehicle && this.grounded && isCounterSteer && absSpdPre > 5 && this._skidCooldown <= 0) {
        this._skidCooldown = 0.3;
        const skid = clamp(absSpdPre / 14, 0.5, 1);
        this._spawnFootDust(-1, skid, true);
        this._spawnFootDust(1, skid, true);
      }

      // Walk-mode sprint ignition feel (subtle squash impulse + 4-particle dust puff)
      const isSprintingNow = this.mode === 'walk' && this.grounded && boost && Math.abs(forward) > 0.05;
      if (isSprintingNow && !this._wasSprinting && this._sprintBurstCooldown <= 0) {
        this._sprintBurstCooldown = 0.6;
        this._squashY = 0.93;
        this._squashVel = -0.6;
        this._spawnDustBurst(this.pos.x, groundY, this.pos.z, 4, 2.0);
      }
      this._wasSprinting = isSprintingNow;

      // Coyote time & jump input buffering for walk, bike & dragon modes
      const canJumpMode = this.mode === 'walk' || this.mode === 'bike' || this.mode === 'dragon';
      if (this.grounded && canJumpMode) {
        this._coyoteTimer = COYOTE_TIME[this.mode] || 0.12;
      } else {
        this._coyoteTimer = Math.max(0, this._coyoteTimer - dt);
      }

      let didJump = false;
      if (canJumpMode && this._jumpBufferTimer > 0 && this._coyoteTimer > 0) {
        if (this.mode === 'dragon') {
          this.vy = 18;
        } else if (this.mode === 'walk') {
          const takeoffAbsSpd = Math.max(Math.abs(this.speed), Math.abs(this._prevSpeed));
          const sprintLiftNorm = clamp((takeoffAbsSpd - 12) / 8, 0, 1);
          this.vy = 10.5 + sprintLiftNorm * 1.65;
          const takeoffDir = this.speed !== 0 ? Math.sign(this.speed) : Math.sign(this._prevSpeed);
          const carryBase = takeoffDir * takeoffAbsSpd;
          const impulseMult = (boost || sprintLiftNorm > 0)
            ? (1 + 0.03 * (boost ? Math.max(0.5, sprintLiftNorm) : sprintLiftNorm))
            : 1;
          if (impulseMult > 1 && takeoffDir !== 0) {
            const boostedSpd = Math.min(cfg.sprintSpeed, takeoffAbsSpd * impulseMult);
            this.speed = takeoffDir * Math.max(Math.abs(this.speed), boostedSpd);
          }
          this._jumpCarrySpeed = clamp(carryBase * 0.96 * impulseMult, -cfg.sprintSpeed, cfg.sprintSpeed);
          this._landCarryTimer = 0;
        } else {
          this.vy = 10.5;
        }
        this.grounded = false;
        this._coyoteTimer = 0;
        this._jumpBufferTimer = 0;
        this._sinceJump = 0;
        didJump = true;
        this._stepSmoothY = 0;
        this._squashY = 1.16;
        this._squashVel = 1.25;
        this._earBounce = 1.0;
        this._spawnDustBurst(this.pos.x, groundY, this.pos.z, 7, 2.5);
        this.audio?.playJump?.(false);
      }

      // Downhill slope snap prevents micro-hopping on Libe Slope; variable jump height & apex hang in walk mode
      const absSpdSnap = Math.abs(this.speed);
      const slopeSnapTol = Math.min(0.9, Math.max(0.28 + absSpdSnap * 0.008, absSpdSnap * dt * 0.6 + 0.05));
      if (wasGrounded && !didJump && this.pos.y > groundY && (this.pos.y - groundY) <= slopeSnapTol) {
        this.pos.y = groundY;
        this.vy = 0;
        this.grounded = true;
        this._sinceJump = 0;
      } else if (!this.grounded || this.pos.y > groundY + 0.05) {
        if (!didJump) this._sinceJump += dt;
        if (this.mode === 'walk' && !jumpUp && this.vy > 4.2 && this._sinceJump >= JUMP_CUT_GRACE) {
          this.vy *= Math.exp(-9.5 * dt);
        }
        const grav = (this.mode === 'walk' && Math.abs(this.vy) < 2.2) ? 22 : 28;
        this.vy -= grav * dt;
        this.pos.y += this.vy * dt;
        if (this.pos.y <= groundY) {
          this.pos.y = groundY;
          this.vy = 0;
          this.grounded = true;
          this._sinceJump = 0;
          if (this.mode === 'walk' && Math.abs(this._jumpCarrySpeed) > 1.5) {
            this._landCarryTimer = 0.24;
          } else {
            this._jumpCarrySpeed = 0;
            this._landCarryTimer = 0;
          }
        }
      } else {
        this.pos.y = groundY;
        this.vy = 0;
        this.grounded = true;
        this._sinceJump = 0;
        if (this._landCarryTimer > 0) {
          this._landCarryTimer = Math.max(0, this._landCarryTimer - dt);
          if (this._landCarryTimer <= 0) {
            this._jumpCarrySpeed = 0;
          }
        } else {
          this._jumpCarrySpeed = 0;
        }
      }
      this.altitude = Math.max(0, this.pos.y - groundY);

      const bear = this.models.bear;
      if (bear.flameL) bear.flameL.visible = false;
      if (bear.flameR) bear.flameR.visible = false;

      // Terrain slope alignment + second-order spring-damped vehicle suspension & two-wheeler lean
      const accelRate = (this.speed - this._prevSpeed) / Math.max(dt, 0.001);
      this._accelRate += (accelRate - this._accelRate) * (1 - Math.exp(-10.0 * dt));

      // Sprint-to-idle crisp deceleration foot-plant detection (0.29s asymmetric heel-strike envelope)
      if (
        this.mode === 'walk' && this.grounded
        && (forward === 0 || (!boost && Math.abs(targetSpeed) < absSpdPre))
        && absSpdPre > 6.5
        && this._accelRate < -12
        && this._stopPlantCooldown <= 0
      ) {
        this._stopPlantTimer = 0.29;
        this._stopPlantCooldown = 0.52;
        this._stopPlantSide = Math.sin(this.animTime) >= 0 ? 1 : -1;
        this._stopPlantScuffDone = false;
        this._squashVel -= 0.5;
        this._landFlexVel += 1.2;
        this._spawnFootDust(this._stopPlantSide, clamp(absSpdPre / 16, 0.55, 0.9), true, true);
        this.audio?.playFootstep?.(true, this.cameraMode === 'firstPerson');
      }
      const fourWheeled = this.mode === 'car' || this.mode === 'tcat';
      const orientDamp = 1 - Math.exp(-(fourWheeled ? 14.0 : 9.0) * dt);
      const suspCfg = VEHICLE_SUSP_CONFIG[this.mode];
      this._stepSmoothY *= Math.exp(-(isVehicle ? 18 : 15) * dt);

      if (this.grounded) {
        this._prevSlopePitch = this._slope.pitch;
        this._prevSlopeRoll = this._slope.roll;
        const prevFwdGrade = this._fwdGrade;
        if (isVehicle) {
          const wb = this.models[this.mode].wheelbase || VEHICLE_WHEELBASE[this.mode];
          this._sampleFourWheelPlane(this.pos.x, this.pos.z, this.yaw, wb);
        } else {
          this._sampleTerrainSlope(this.pos.x, this.pos.z, this.yaw, SLOPE_HALF_SPAN.walk);
        }

        // Walking averages the grade over several treads so stairs read as a ramp
        const { fwdGrade, latGrade } = this._slope;
        this._fwdGrade += (fwdGrade - this._fwdGrade) * (isVehicle ? 1 : 1 - Math.exp(-8 * dt));
        // Absorb only the height change the local grade does not explain, so steady hills add no lag
        if (wasGrounded && !didJump) {
          const slipYaw = this._driftSlip * 0.72;
          const gradeRise = this.speed * dt
            * ((this._fwdGrade + prevFwdGrade) * 0.5 * Math.cos(slipYaw) + latGrade * Math.sin(slipYaw));
          const step = clamp(groundY - this._prevGroundY - gradeRise, -STEP_ABSORB_MAX, STEP_ABSORB_MAX);
          this._stepSmoothY = clamp(this._stepSmoothY - step, -STEP_OFFSET_MAX, STEP_OFFSET_MAX);
        }

        let slopePitchWeight = 1.0;
        let slopeRollWeight = 1.0;
        let bankRoll = 0;

        if (this.mode === 'walk') {
          slopePitchWeight = 0.45;
          slopeRollWeight = 0.35;
        } else if (this.mode === 'bike') {
          // Damped bicycle counter-lean spring: brief counter-steer flick on turn initiation before deep corner lean-in
          const turnDelta = turn - this._prevBikeTurn;
          if (Math.abs(turnDelta) > 0.25 && absSpdNow > 2.0) {
            this._bikeLeanVel -= clamp(turnDelta, -1.5, 1.5) * 1.15 * clamp(absSpdNow / 10, 0.25, 1);
          }
          const bikeLeanF = -this._bikeCounterLean * 72 - this._bikeLeanVel * 11.5;
          this._bikeLeanVel += bikeLeanF * sdt;
          this._bikeCounterLean = clamp(this._bikeCounterLean + this._bikeLeanVel * sdt, -0.14, 0.14);
          this._prevBikeTurn = turn;
          bankRoll = clamp(this._yawVel * 0.155 * (0.28 + 0.72 * normSpd) + this._bikeCounterLean, -0.34, 0.34);
        } else if (this.mode === 'dragon') {
          bankRoll = clamp(this._yawVel * 0.145 * normSpd, -0.36, 0.36);
        }
        if (this.mode !== 'bike') {
          this._bikeCounterLean = 0;
          this._bikeLeanVel = 0;
          this._prevBikeTurn = 0;
        }

        const targetPitch = clamp(this._slope.pitch * slopePitchWeight, -VEHICLE_PITCH_MAX, VEHICLE_PITCH_MAX);
        const targetRoll = clamp(this._slope.roll * slopeRollWeight + bankRoll, -0.42, 0.42);
        this._pitch += (targetPitch - this._pitch) * orientDamp;
        this._roll += (targetRoll - this._roll) * orientDamp;

        if (suspCfg) {
          // Stop-settle suspension nod impulse when decelerating/braking to a halt
          const prevAbsSpd = Math.abs(this._prevSpeed);
          const activeDecel = this._accelRate < -4 || handbrake || isCounterSteer || this._isBraking;
          if (
            absSpdNow < 0.45
            && prevAbsSpd >= 0.45
            && (activeDecel || this._wasVehicleDecel)
            && this._stopNodCooldown <= 0
          ) {
            const nodScale = clamp(Math.abs(this._accelRate) / 14, 0.55, 1.25);
            const stopDir = this._prevSpeed >= 0 ? -1 : 1;
            this._suspPitchVel += stopDir * suspCfg.stopNodPitch * nodScale;
            this._suspHeaveVel -= suspCfg.stopNodHeave * nodScale;
            this._stopNodCooldown = 0.55;
            this._wasVehicleDecel = false;
          } else {
            this._wasVehicleDecel = absSpdNow >= 0.45 && activeDecel;
          }

          // Longitudinal acceleration squat / braking nose-dive + static hill grade weight transfer (nose-light uphill, nose-heavy downhill)
          const gradeWeightPitch = this._slope.pitch * suspCfg.gradePitch;
          const targetSuspPitch = clamp(this._accelRate * suspCfg.pitchGain + gradeWeightPitch, -suspCfg.pitchMax, suspCfg.pitchMax);
          const spForce = (targetSuspPitch - this._suspPitch) * suspCfg.pitchK - this._suspPitchVel * suspCfg.pitchD;
          this._suspPitchVel += spForce * sdt;
          this._suspPitch = clamp(this._suspPitch + this._suspPitchVel * sdt, -suspCfg.pitchMax * 1.4, suspCfg.pitchMax * 1.4);

          // Lateral cornering G-force outward body roll + static lateral camber weight shift
          const latG = this.speed * this._yawVel;
          const gradeWeightRoll = -this._slope.roll * suspCfg.gradeRoll;
          const targetSuspRoll = clamp(-latG * suspCfg.rollGain + gradeWeightRoll, -suspCfg.rollMax, suspCfg.rollMax);
          const srForce = (targetSuspRoll - this._suspRoll) * suspCfg.rollK - this._suspRollVel * suspCfg.rollD;
          this._suspRollVel += srForce * sdt;
          this._suspRoll = clamp(this._suspRoll + this._suspRollVel * sdt, -suspCfg.rollMax * 1.4, suspCfg.rollMax * 1.4);

          // Terrain pitch curvature (hill crests/dips) heave + pitch excitation & lateral camber roll excitation
          const invSdt = 1 / Math.max(sdt, 0.008);
          const slopeRate = clamp((this._slope.pitch - this._prevSlopePitch) * invSdt, -4.5, 4.5);
          const rollRate = clamp((this._slope.roll - this._prevSlopeRoll) * invSdt, -4.0, 4.0);
          if (Math.abs(this.speed) > 1.5) {
            const hillSpdScale = 0.35 + 0.65 * normSpd;
            if (Math.abs(slopeRate) > 0.04) {
              this._suspHeaveVel += clamp(-slopeRate * suspCfg.crestHeave * hillSpdScale, -0.55, 0.55) * sdt * 25;
              this._suspPitchVel += clamp(-slopeRate * suspCfg.crestPitch * hillSpdScale, -0.45, 0.45) * sdt * 22;
            }
            if (Math.abs(rollRate) > 0.04) {
              this._suspRollVel += clamp(-rollRate * suspCfg.camberRoll * hillSpdScale, -0.40, 0.40) * sdt * 22;
            }
          }
          const shForce = -this._suspHeave * suspCfg.heaveK - this._suspHeaveVel * suspCfg.heaveD;
          this._suspHeaveVel += shForce * sdt;
          this._suspHeave = clamp(this._suspHeave + this._suspHeaveVel * sdt, -suspCfg.heaveMax, suspCfg.heaveMax * 0.75);
        }
      } else {
        const airPitch = clamp(this.vy * 0.015, -0.26, 0.26);
        const airRoll = (this.mode === 'bike' || this.mode === 'dragon') ? clamp(this._yawVel * 0.1, -0.24, 0.24) : 0;
        this._pitch += (airPitch - this._pitch) * (1 - Math.exp(-5.5 * dt));
        this._roll += (airRoll - this._roll) * (1 - Math.exp(-5.5 * dt));
        if (this.mode === 'bike') {
          const bikeLeanF = -this._bikeCounterLean * 45 - this._bikeLeanVel * 10;
          this._bikeLeanVel += bikeLeanF * sdt;
          this._bikeCounterLean = clamp(this._bikeCounterLean + this._bikeLeanVel * sdt, -0.14, 0.14);
          this._prevBikeTurn = turn;
        }

        if (suspCfg) {
          this._wasVehicleDecel = false;
          // Unload suspension springs smoothly in mid-air
          this._suspPitchVel += (-this._suspPitch * suspCfg.pitchK * 0.5 - this._suspPitchVel * suspCfg.pitchD) * sdt;
          this._suspPitch += this._suspPitchVel * sdt;
          this._suspRollVel += (-this._suspRoll * suspCfg.rollK * 0.5 - this._suspRollVel * suspCfg.rollD) * sdt;
          this._suspRoll += this._suspRollVel * sdt;
          this._suspHeaveVel += ((suspCfg.heaveMax * 0.35 - this._suspHeave) * suspCfg.heaveK * 0.4 - this._suspHeaveVel * suspCfg.heaveD) * sdt;
          this._suspHeave = clamp(this._suspHeave + this._suspHeaveVel * sdt, -suspCfg.heaveMax, suspCfg.heaveMax * 0.75);
        }
      }

      const planeTarget = fourWheeled && this.grounded ? clamp(this._avgWheelY - groundY, -0.18, 0.32) : 0;
      this._wheelPlaneOffset += (planeTarget - this._wheelPlaneOffset) * (1 - Math.exp(-14 * dt));
      this._prevGroundY = groundY;

      // Reactive brake lights across vehicles (car, TCAT, bike rear reflector, dragon tail glow)
      if (this.mode === 'car' || this.mode === 'tcat' || this.mode === 'bike' || this.mode === 'dragon') {
        const speedMagRate = (absSpdNow - Math.abs(this._prevSpeed)) / Math.max(dt, 0.001);
        braking = handbrake || isCounterSteer || (speedMagRate < -9 && absSpdNow > 1.5);
        if (this.mode === 'car' || this.mode === 'tcat') {
          this._reverseGlow += ((this.speed < -0.4 ? 1 : 0) - this._reverseGlow) * (1 - Math.exp(-16 * dt));
          this._setReverseLights(this.models[this.mode], this._reverseGlow);
        }
      }

      // Subtle Big Red Roadster twin exhaust puffs under hard acceleration
      if (this.mode === 'car' && forward > 0 && accelRate > 12 && this._carExhaustCooldown <= 0) {
        this._carExhaustCooldown = boost ? 0.085 : 0.13;
        this._exEuler.set(this._pitch, this.yaw, this._roll, 'YXZ');
        this._exDir.set(0, 0.35, 2.6 + Math.abs(this.speed) * 0.06).applyEuler(this._exEuler);
        for (let s = -1; s <= 1; s += 2) {
          this._exLocal.set(s * 0.52, 0.30, 2.22).applyEuler(this._exEuler);
          this._spawnParticle(
            this.pos.x + this._exLocal.x,
            this.pos.y + this._exLocal.y,
            this.pos.z + this._exLocal.z,
            this._exDir.x + (Math.random() - 0.5) * 0.4,
            this._exDir.y + Math.random() * 0.3,
            this._exDir.z + (Math.random() - 0.5) * 0.4,
            0.34 + Math.random() * 0.12,
            0.22,
            0.95,
            0.86, 0.86, 0.88,
            0.78, 0.80, 0.84
          );
        }
      }

      // Subtle TCAT Route 30 rear-left diesel launch puff under hard acceleration
      if (this.mode === 'tcat' && forward > 0 && accelRate > 8 && this._tcatExhaustCooldown <= 0) {
        this._tcatExhaustCooldown = boost ? 0.095 : 0.14;
        this._exEuler.set(this._pitch, this.yaw, this._roll, 'YXZ');
        this._exDir.set(0, 0.42, 2.8 + absSpdNow * 0.05).applyEuler(this._exEuler);
        this._exLocal.set(-0.82, 0.34, 4.58).applyEuler(this._exEuler);
        this._spawnParticle(
          this.pos.x + this._exLocal.x,
          this.pos.y + this._exLocal.y,
          this.pos.z + this._exLocal.z,
          this._exDir.x + (Math.random() - 0.5) * 0.45,
          this._exDir.y + Math.random() * 0.3,
          this._exDir.z + (Math.random() - 0.5) * 0.45,
          0.42 + Math.random() * 0.14,
          0.34,
          1.15,
          0.44, 0.45, 0.48,
          0.66, 0.68, 0.72
        );
      }

      // Winter cold-start condensation vapor wisps at low speed/idle for Roadster & TCAT
      if ((this.mode === 'car' || this.mode === 'tcat') && absSpdNow < 7 && this._coldVaporCooldown <= 0 && this._surfaceCondition() === 'snow') {
        this._coldVaporCooldown = 0.24 + Math.random() * 0.12;
        this._exEuler.set(this._pitch, this.yaw, this._roll, 'YXZ');
        this._exDir.set(0, 0.65, 0.75).applyEuler(this._exEuler);
        if (this.mode === 'car') {
          for (let s = -1; s <= 1; s += 2) {
            this._exLocal.set(s * 0.52, 0.30, 2.22).applyEuler(this._exEuler);
            this._spawnParticle(
              this.pos.x + this._exLocal.x,
              this.pos.y + this._exLocal.y,
              this.pos.z + this._exLocal.z,
              this._exDir.x + (Math.random() - 0.5) * 0.22,
              this._exDir.y + Math.random() * 0.18,
              this._exDir.z + (Math.random() - 0.5) * 0.22,
              0.62 + Math.random() * 0.22,
              0.16,
              0.65,
              0.92, 0.95, 0.99,
              0.86, 0.90, 0.96,
              -0.18
            );
          }
        } else {
          this._exLocal.set(-0.82, 0.34, 4.58).applyEuler(this._exEuler);
          this._spawnParticle(
            this.pos.x + this._exLocal.x,
            this.pos.y + this._exLocal.y,
            this.pos.z + this._exLocal.z,
            this._exDir.x + (Math.random() - 0.5) * 0.28,
            this._exDir.y + Math.random() * 0.22,
            this._exDir.z + (Math.random() - 0.5) * 0.28,
            0.70 + Math.random() * 0.24,
            0.26,
            0.95,
            0.90, 0.94, 0.98,
            0.84, 0.88, 0.95,
            -0.20
          );
        }
      }

      // High-speed hard-turn dust puffs (sprint dust comes from foot strikes, car dust from its tires)
      if (this.grounded && this.mode !== 'car' && this._dustCooldown <= 0 && Math.abs(turn) > 0.5 && normSpd > 0.55) {
        this._dustCooldown = 0.16;
        this._spawnDustBurst(this.pos.x, groundY, this.pos.z, 5, 1.8);
      }

      // Dragon Rocket dynamic twin afterburners & instanced exhaust
      if (this.mode === 'dragon') {
        const dr = this.models.dragon;
        const on = Math.abs(this.speed) > 12;
        const targetFlame = on ? (boost ? 1.65 : 0.95) : 0;
        this._flameThrust += (targetFlame - this._flameThrust) * (1 - Math.exp(-12 * dt));
        if (dr.flameL && dr.flameR) {
          const show = this._flameThrust > 0.08;
          dr.flameL.visible = show;
          dr.flameR.visible = show;
          if (show) {
            const flickL = 0.88 + Math.sin(t * 54) * 0.15 + Math.sin(t * 87) * 0.08;
            const flickR = 0.88 + Math.sin(t * 57 + 1.1) * 0.15 + Math.sin(t * 91) * 0.08;
            const diffL = 1 - turn * 0.14;
            const diffR = 1 + turn * 0.14;
            dr.flameL.scale.set(boost ? 1.15 : 1, this._flameThrust * flickL * diffL, boost ? 1.15 : 1);
            dr.flameR.scale.set(boost ? 1.15 : 1, this._flameThrust * flickR * diffR, boost ? 1.15 : 1);
          }
        }
        if (on) {
          this._exhaustAccum += dt * (boost ? 32 : 18);
          while (this._exhaustAccum >= 1) {
            this._exhaustAccum -= 1;
            this._spawnDualExhaust(0.22, 0.62, 1.38, 4.5 + Math.abs(this.speed) * 0.15, 0.25, boost);
          }
        } else {
          this._exhaustAccum = 0;
        }
      }
    }

    // Detect landing impact (squash, slope-aware landing knee flex, vehicle suspension heave, dust burst, tilted landing ring, camera dip, audio)
    if (!wasGrounded && this.grounded && prevVy < -3.0) {
      const impact = Math.abs(prevVy);
      const jpSoft = this.mode === 'jetpack' ? 0.7 : 1.0;
      const isWalkLand = this.mode === 'walk';
      const landSlopePitch = isWalkLand ? this._slope.pitch : 0;
      const landSlopeRoll = isWalkLand ? this._slope.roll : 0;
      const landDownhill = clamp(-landSlopePitch / 0.28, 0, 1);
      const landUphill = clamp(landSlopePitch / 0.28, 0, 1);
      const slopeFlexMult = 1 + 0.34 * landDownhill - 0.26 * landUphill;
      this._landSlopePitch = landSlopePitch;
      this._landSlopeRoll = landSlopeRoll;
      this._squashY = Math.max(0.74, 1 - Math.min(0.24, impact * 0.012 * slopeFlexMult) * jpSoft);
      this._squashVel = -1.4 * jpSoft * (1 + 0.18 * landDownhill - 0.14 * landUphill);
      this._landFlexVel += Math.min(8.5, impact * 0.48 * slopeFlexMult) * jpSoft;
      this._landImpact = clamp(((impact - 3.0) / 14.0) * (1 + 0.22 * landDownhill - 0.18 * landUphill), 0.15, 1.0);
      this._landFollowVel += 2.8 * this._landImpact * (1 - 0.18 * landUphill);
      if (isWalkLand && Math.abs(landSlopeRoll) > 0.06) {
        this._landLeadSide = landSlopeRoll > 0 ? -1 : 1;
      } else {
        this._landLeadSide = Math.sin(this.animTime) >= 0 ? 1 : -1;
      }
      if (isWalkLand && landDownhill > 0.08 && this.speed > 1.0) {
        this.speed *= 1 - clamp(landDownhill * (0.12 + 0.14 * this._landImpact), 0, 0.26);
      }
      this._suspHeaveVel -= Math.min(2.6, impact * 0.16);
      this._suspPitchVel -= Math.min(0.6, impact * 0.035);
      this._earBounce = Math.min(1, impact * 0.08);
      this._camDipVel += Math.min(4.2, impact * 0.2);
      this._spawnLandingDust(impact);
      const landSurf = this._footSurface(this.pos.x, this.pos.z);
      if (prevVy < -4.0 || this.mode === 'dragon' || landSurf === 'rain') {
        const ringScale = clamp(1.9 + impact * 0.14, 2.0, 4.2);
        const ringTint = this.mode === 'dragon' ? 0xffa670 : (DUST_TINTS[landSurf] || DUST_TINTS.autumn).ring;
        this._spawnLandingRing(this.pos.x, this.pos.y, this.pos.z, ringScale, ringTint);
      }
      this.audio?.playLand?.(impact);
    }

    // Clamp to campus bounds
    this.pos.x = Math.max(this.terrain.xMin + 25, Math.min(this.terrain.xMax - 25, this.pos.x));
    this.pos.z = Math.max(this.terrain.zMin + 25, Math.min(this.terrain.zMax - 25, this.pos.z));

    const visualY = this.pos.y + this._stepSmoothY;
    this.root.position.set(this.pos.x, visualY + this._wheelPlaneOffset, this.pos.z);
    this.root.rotation.y = this.yaw;
    this.root.rotation.x = this._pitch;
    this.root.rotation.z = this._roll;

    const isPhotoMode = !!(typeof window !== 'undefined' && window.__CORNELL__?.hud?.photoMode);

    // Animate limbs / wheels & footstep stride audio
    const prevAnimTime = this.animTime;
    if (this.mode === 'walk' && this.grounded) {
      const absWalkGroundSpd = Math.abs(this.speed);
      if (absWalkGroundSpd < 0.35) {
        const nearestNeutral = Math.round(this.animTime / Math.PI) * Math.PI;
        this.animTime += (nearestNeutral - this.animTime) * (1 - Math.exp(-8.0 * dt));
        if (Math.abs(nearestNeutral - this.animTime) < 0.0005) this.animTime = nearestNeutral;
      } else {
        const walkSwing = Math.min(1, absWalkGroundSpd / 8) * (boost ? 0.92 : 0.70);
        const activeLegSwing = walkSwing * (1 - this._climb * 0.14 - this._descend * 0.12);
        const stepLen = clamp(2 * 0.80 * Math.sin(Math.max(0.28, activeLegSwing)) * (1 - 0.14 * this._climb), 0.55, 1.55);
        this.animTime += (absWalkGroundSpd / stepLen) * Math.PI * dt;
      }
    } else {
      this.animTime += dt * (2 + Math.abs(this.speed) * 0.75) * (1 + this._climb * 0.14);
    }
    if (this.mode === 'walk' || this.mode === 'jetpack') {
      this._updateBearAnimation(dt, t, forward, turn, boost);
      if (this.mode === 'walk' && this.grounded && Math.abs(this.speed) > 1.5) {
        const strideIdx = Math.floor(this.animTime / Math.PI);
        if (Math.floor(prevAnimTime / Math.PI) !== strideIdx) {
          const absSpd = Math.abs(this.speed);
          const steep = Math.max(this._climb, this._descend);
          const sprinting = boost && absSpd > 8;
          const surf = this._footSurface(this.pos.x, this.pos.z);
          const walkingEmit = absSpd > 3 && (surf === 'snow' || surf === 'rain' || surf === 'path');
          if (sprinting || (steep > 0.45 && absSpd > 3) || walkingEmit) {
            // The planted foot at each crossing: left on even strides, right on odd, swapped when backpedaling
            const side = ((strideIdx & 1) === 0 ? -1 : 1) * (this.speed < 0 ? -1 : 1);
            const footIntensity = sprinting
              ? clamp(absSpd / 20, 0.5, 1)
              : (steep > 0.45 ? 0.35 + steep * 0.3 : 0.32);
            this._spawnFootDust(side, footIntensity, false, sprinting);
          }
          this.audio?.playFootstep?.(boost, this.cameraMode === 'firstPerson');
        }
      }
    } else {
      const m = this.models[this.mode];
      if (m && m.bodyGroup) {
        // Deterministic zero-GC engine-idle micro-vibration (strictly 0 airborne or in Photo Mode)
        let idleY = 0;
        let idleRoll = 0;
        if (this.grounded && !isPhotoMode) {
          const idleFactor = 1 - clamp(Math.abs(this.speed) / 8, 0, 1);
          if (idleFactor > 0.001) {
            const tau = Math.PI * 2;
            if (this.mode === 'car') {
              idleY = (Math.sin(t * 16 * tau) * 0.65 + Math.sin(t * 23 * tau + 0.9) * 0.35) * 0.0028 * idleFactor;
              idleRoll = (Math.sin(t * 16 * tau + 0.6) * 0.6 + Math.cos(t * 23 * tau) * 0.4) * 0.0018 * idleFactor;
            } else if (this.mode === 'tcat') {
              idleY = (Math.sin(t * 9.5 * tau) * 0.68 + Math.sin(t * 14 * tau + 1.2) * 0.32) * 0.0052 * idleFactor;
              idleRoll = (Math.sin(t * 9.5 * tau + 0.5) * 0.65 + Math.cos(t * 14 * tau) * 0.35) * 0.0032 * idleFactor;
            } else if (this.mode === 'dragon') {
              idleY = (Math.sin(t * 28 * tau) * 0.6 + Math.sin(t * 37 * tau + 0.7) * 0.4) * 0.0022 * idleFactor;
              idleRoll = (Math.sin(t * 28 * tau + 0.4) * 0.6 + Math.cos(t * 37 * tau) * 0.4) * 0.0016 * idleFactor;
            }
          }
        }
        const bikeChassisRoll = this.mode === 'bike' ? clamp(-this._bikeCounterLean * 0.35, -0.06, 0.06) : 0;
        m.bodyGroup.position.y = this._suspHeave + idleY;
        m.bodyGroup.rotation.x = this._suspPitch;
        m.bodyGroup.rotation.z = this._suspRoll + idleRoll + bikeChassisRoll;
        if (m.suspUnits && m.suspUnits.length) {
          const wb = m.wheelbase;
          const fz = wb ? wb.frontZ : 1.0;
          const ht = wb ? wb.halfTrack : 0.5;
          for (let i = 0; i < m.suspUnits.length; i++) {
            const u = m.suspUnits[i];
            const cornerDisp = this._suspHeave - this._suspPitch * u.zSign * fz * 0.65 + this._suspRoll * u.xSign * ht * 0.75;
            u.mesh.scale.y = clamp(1 + cornerDisp * (u.gain || 2.2), 0.72, 1.26);
          }
        }
      }
      if (m && m.wheels) {
        const radius = WHEEL_RADIUS[this.mode] || 0.4;
        const baseDTheta = (this.speed * dt) / radius;
        const halfTrack = m.wheelbase?.halfTrack || 0;
        const invSpd = 1 / Math.max(1, Math.abs(this.speed));
        const rearStart = m.wheels.length >= 4 ? 2 : 1;
        const rearSlipMult = 1 + driftNorm * 0.6;
        for (let i = 0; i < m.wheels.length; i++) {
          const w = m.wheels[i];
          const wx = w.position.x !== 0 ? w.position.x : (w.parent ? w.parent.position.x : 0);
          const side = wx < -0.05 ? -1 : (wx > 0.05 ? 1 : 0);
          const cornerMult = side !== 0 && halfTrack > 0
            ? clamp(1 + side * this._yawVel * halfTrack * invSpd, 0.5, 1.5)
            : 1;
          const slipMult = i >= rearStart ? rearSlipMult : 1;
          w.rotation.x -= baseDTheta * cornerMult * slipMult;
        }
      }
      const pivots = this._vehicleRig.steerPivots[this.mode];
      if ((pivots && pivots.length) || (m && m.steerGroup)) {
        const absSpdVeh = Math.abs(this.speed);
        const baseMaxSteer = MAX_STEER_ANGLE[this.mode] || 0.38;
        const speedSteerScale = (this.mode === 'car' || this.mode === 'tcat' || this.mode === 'dragon')
          ? (1 - 0.45 * clamp(absSpdVeh / cfg.sprintSpeed, 0, 1))
          : 1;
        const maxSteer = baseMaxSteer * speedSteerScale;
        const targetSteer = turn * maxSteer;
        const steerDampRate = turn !== 0 ? 14 : 8;
        this._steerAngle += (targetSteer - this._steerAngle) * (1 - Math.exp(-steerDampRate * dt));
        if (pivots) {
          const useAckermann = pivots.length >= 2;
          for (let i = 0; i < pivots.length; i++) {
            if (useAckermann && this._steerAngle !== 0) {
              const isInner = (this._steerAngle * pivots[i].position.x) < 0;
              pivots[i].rotation.y = this._steerAngle * (isInner ? 1.12 : 0.90);
            } else {
              pivots[i].rotation.y = this._steerAngle;
            }
          }
        }
        if (m && m.steerGroup) {
          m.steerGroup.rotation.y = this._steerAngle;
        }
        if (m && m.steeringWheel) {
          const wheelRatio = this.mode === 'tcat' ? 9.0 : 6.5;
          m.steeringWheel.rotation.z = -this._steerAngle * wheelRatio;
        }
      }
    }

    // Track live boost / air-brake / braking flags for zero-GC telemetry snapshot
    this._isAirBraking = brakingAir;
    this._isBraking = braking;
    this._isBoosting = boost && !brakingAir && !braking;

    // Time-of-day emissive headlight cones, reactive taillights & TCAT cabin glow
    this._updateVehicleLighting(dt, t, braking, boost);

    // Continuous wind-rush, subtle vehicle motion foley & ambient McGraw Tower chimes / gorge audio
    const speedNorm = clamp(Math.abs(this.speed) / cfg.sprintSpeed, 0, 1);
    const airspeed3D = this.mode === 'jetpack'
      ? Math.hypot(this.vel.x, this.vy, this.vel.z)
      : Math.abs(this.speed);
    const fovSpeedNorm = this.mode === 'jetpack'
      ? clamp(airspeed3D / cfg.sprintSpeed, 0, 1.15)
      : speedNorm;
    const vertSpeedNorm = this.mode === 'jetpack' ? clamp(Math.abs(this.vy) / 24, 0, 1) : 0;
    const speedForWind = clamp((airspeed3D - 12) / 62, 0, 1);
    const altNorm = clamp(this.altitude / 90, 0, 1);
    const windLevel = clamp(speedForWind * 0.85 + altNorm * 0.42 + vertSpeedNorm * 0.35, 0, 1);
    this.audio?.setWindLevel?.(windLevel, altNorm, vertSpeedNorm);
    this.audio?.setVehicleMotion?.(this.mode, speedNorm, boost, driftNorm);
    this.audio?.updateAmbient?.(this.pos, dt);

    // Update single-draw-call instanced particle system, contrails & pooled landing rings
    this._updateParticles(dt);
    this._updateContrails(dt);
    this._updateLandingRings(dt);

    // Speed-reactive zero-GC multi-mode camera (spring-damped follow/shoulder, velocity look-ahead, dynamic FOV)
    if (!isPhotoMode) {
      const modeFovOffset = this.cameraMode === 'firstPerson' ? 4 : (this.cameraMode === 'shoulder' ? -2 : 0);
      const fovAdd = (FOV_BOOST_MAX[this.mode] || 3) * fovSpeedNorm
        + (this.mode === 'jetpack' ? vertSpeedNorm * 2.2 : 0)
        + ((this.mode === 'jetpack' || this.mode === 'dragon') && boost ? 3 * Math.max(0.35, fovSpeedNorm) : 0)
        + (this.mode === 'walk' && boost && speedNorm > 0.5 ? 1.8 * speedNorm : 0)
        + clamp(this._accelRate * 0.03, -1.2, 2.0);
      const targetFov = clamp(BASE_FOV + modeFovOffset + fovAdd, BASE_FOV - 2.5, 74);
      const fovForce = (targetFov - this.camera.fov) * 36 - this._fovVel * 11.4;
      this._fovVel += fovForce * sdt;
      const nextFov = clamp(this.camera.fov + this._fovVel * sdt, BASE_FOV - 3, 74.5);
      if (Math.abs(nextFov - this.camera.fov) > 0.01) {
        this.camera.fov = nextFov;
        this.camera.updateProjectionMatrix();
      }
    } else {
      this._fovVel = 0;
    }

    // Damped vertical landing-impact camera dip spring
    const dipForce = -this._camDip * 90 - this._camDipVel * 12;
    this._camDipVel += dipForce * sdt;
    this._camDip = clamp(this._camDip + this._camDipVel * sdt, -0.1, 0.75);

    // Damped grounded walk stride bob & sprint-energy blend for first-person, shoulder & follow modes (settles cleanly to 0 at rest)
    const absWalkSpd = Math.abs(this.speed);
    const isWalkGrounded = this.mode === 'walk' && this.grounded && !isPhotoMode;
    const targetStrideBlend = (isWalkGrounded && absWalkSpd > 0.35)
      ? clamp((absWalkSpd - 0.5) / 8, 0, 1.15)
      : 0;
    const bobDamp = 1 - Math.exp(-10 * dt);
    this._strideBobBlend += (targetStrideBlend - this._strideBobBlend) * bobDamp;
    if (this._strideBobBlend < 0.0002 && targetStrideBlend === 0) this._strideBobBlend = 0;

    const targetSprintSway = (isWalkGrounded && boost && absWalkSpd > 8.0)
      ? clamp((absWalkSpd - 8.0) / 10.0, 0, 1)
      : 0;
    if (isPhotoMode) {
      this._sprintSwayBlend = 0;
    } else {
      this._sprintSwayBlend += (targetSprintSway - this._sprintSwayBlend) * (1 - Math.exp(-7 * dt));
      if (this._sprintSwayBlend < 0.0005 && targetSprintSway === 0) this._sprintSwayBlend = 0;
    }
    const sBlend = this._sprintSwayBlend;

    // Smooth vehicle mount/dismount camera rig interpolation (distance, height, 1st-person eye level)
    this._modeCamTimer = Math.max(0, this._modeCamTimer - dt);
    const rigRate = this._modeCamTimer > 0 ? 6.5 : 10.0;
    const rigDamp = 1 - Math.exp(-rigRate * dt);
    const targetEyeY = FIRST_PERSON_EYE_Y[this.mode] || 1.82;
    this._camDistCur += (cfg.camDist - this._camDistCur) * rigDamp;
    this._camHCur += (cfg.camH - this._camHCur) * rigDamp;
    this._camEyeYCur += (targetEyeY - this._camEyeYCur) * rigDamp;

    // Subtle 1st-person organic heel-strike stride bob, micro-roll & sprint lean-pitch / landing nod
    // Strictly zeroed when idle, airborne, in vehicles, or in Photo Mode
    const isFpWalkContext = this.cameraMode === 'firstPerson' && isWalkGrounded;
    const isFpWalking = isFpWalkContext && absWalkSpd > 0.35;
    if (isPhotoMode) {
      this._headBobY = 0;
      this._headBobSway = 0;
      this._fpStrideRoll = 0;
      this._fpStridePitch = 0;
    } else {
      const fpSpdScale = isFpWalking
        ? clamp(absWalkSpd / 14, 0, 1.0) * (0.30 + 0.70 * clamp(this._strideBobBlend, 0, 1))
        : 0;
      const heelHarmonic = 0.22 + 0.08 * sBlend;
      const rawFpBobY = (Math.sin(this.animTime * 2) - heelHarmonic * Math.cos(this.animTime * 4)) * (0.026 + 0.012 * sBlend) * fpSpdScale;
      const targetHeadBobY = isFpWalking ? clamp(rawFpBobY, -0.042, 0.042) : 0;
      const targetHeadBobSway = isFpWalking ? clamp(Math.cos(this.animTime) * (0.018 + 0.008 * sBlend) * fpSpdScale, -0.026, 0.026) : 0;
      const targetFpRoll = isFpWalking ? clamp(Math.sin(this.animTime) * (0.0065 + 0.0035 * sBlend) * fpSpdScale, -0.010, 0.010) : 0;
      const stridePitchWave = isFpWalking ? (-Math.cos(this.animTime * 2) * (0.0055 + 0.0035 * sBlend) * fpSpdScale) : 0;
      const sprintLeanPitch = isFpWalking ? (-0.0045 * sBlend * fpSpdScale) : 0;
      const landNod = isFpWalkContext ? (-this._landFlex * 0.0085 * (0.5 + 0.5 * this._landImpact)) : 0;
      const targetFpPitch = isFpWalkContext ? clamp(stridePitchWave + sprintLeanPitch + landNod, -0.014, 0.014) : 0;

      this._headBobY += (targetHeadBobY - this._headBobY) * bobDamp;
      this._headBobSway += (targetHeadBobSway - this._headBobSway) * bobDamp;
      this._fpStrideRoll += (targetFpRoll - this._fpStrideRoll) * bobDamp;
      this._fpStridePitch += (targetFpPitch - this._fpStridePitch) * bobDamp;
      if (Math.abs(this._headBobY) < 0.0002 && targetHeadBobY === 0) this._headBobY = 0;
      if (Math.abs(this._headBobSway) < 0.0002 && targetHeadBobSway === 0) this._headBobSway = 0;
      if (Math.abs(this._fpStrideRoll) < 0.0001 && targetFpRoll === 0) this._fpStrideRoll = 0;
      if (Math.abs(this._fpStridePitch) < 0.0001 && targetFpPitch === 0) this._fpStridePitch = 0;
    }

    if (isPhotoMode) {
      this._strideBobY = 0;
      this._strideBobX = 0;
      this._otsStrideRoll = 0;
    } else {
      const isTpWalking = this.cameraMode !== 'firstPerson' && isWalkGrounded && this._strideBobBlend > 0;
      const isOtsWalking = this.cameraMode === 'shoulder' && isWalkGrounded && absWalkSpd > 0.35 && this._strideBobBlend > 0;
      const strideAmpY = this.cameraMode === 'shoulder' ? (0.030 + 0.016 * sBlend) : 0.045;
      const strideAmpX = this.cameraMode === 'shoulder' ? (0.018 + 0.011 * sBlend) : 0.028;
      const targetStrideY = isTpWalking ? Math.sin(this.animTime * 2) * strideAmpY * this._strideBobBlend : 0;
      const targetStrideX = isTpWalking ? Math.cos(this.animTime) * strideAmpX * this._strideBobBlend : 0;
      const targetOtsRoll = isOtsWalking
        ? clamp(Math.sin(this.animTime) * (0.0032 + 0.0023 * sBlend) * clamp(this._strideBobBlend, 0, 1), -0.0055, 0.0055)
        : 0;
      this._strideBobY += (targetStrideY - this._strideBobY) * bobDamp;
      this._strideBobX += (targetStrideX - this._strideBobX) * bobDamp;
      this._otsStrideRoll += (targetOtsRoll - this._otsStrideRoll) * bobDamp;
      if (Math.abs(this._strideBobY) < 0.0002 && targetStrideY === 0) this._strideBobY = 0;
      if (Math.abs(this._strideBobX) < 0.0002 && targetStrideX === 0) this._strideBobX = 0;
      if (Math.abs(this._otsStrideRoll) < 0.0001 && targetOtsRoll === 0) this._otsStrideRoll = 0;
    }

    // Velocity & cornering look-ahead + elastic acceleration pullback / braking compression
    const leadCfg = CAM_LEAD_CONFIG[this.mode] || CAM_LEAD_CONFIG.walk;
    let rawLeadX = this.vel.x * leadCfg.time;
    let rawLeadZ = this.vel.z * leadCfg.time;
    const rawHorizLen = Math.hypot(rawLeadX, rawLeadZ);
    if (rawHorizLen > leadCfg.maxHoriz) {
      const s = leadCfg.maxHoriz / rawHorizLen;
      rawLeadX *= s;
      rawLeadZ *= s;
    }
    const rawLeadY = this.mode === 'jetpack' ? clamp(this.vy * 0.08, -1.3, 1.5) : clamp(this.vy * 0.035, -0.45, 0.55);
    const leadDamp = 1 - Math.exp(-5.8 * sdt);
    this._camVelLead.x += (rawLeadX - this._camVelLead.x) * leadDamp;
    this._camVelLead.y += (rawLeadY - this._camVelLead.y) * leadDamp;
    this._camVelLead.z += (rawLeadZ - this._camVelLead.z) * leadDamp;

    const targetLatShift = clamp(this._yawVel * leadCfg.latGain * (0.35 + speedNorm * 0.65), -1.45, 1.45);
    this._camLatShift += (targetLatShift - this._camLatShift) * (1 - Math.exp(-5.2 * sdt));

    const targetAccelLag = clamp(this._accelRate * 0.0022 + (boost && speedNorm > 0.35 ? 0.035 : 0), -0.06, 0.11);
    this._camAccelLag += (targetAccelLag - this._camAccelLag) * (1 - Math.exp(-5.0 * sdt));

    // Smooth reverse camera pullback & pitch-up clearance for vehicles
    const isVehicleCam = this.mode === 'car' || this.mode === 'tcat' || this.mode === 'bike' || this.mode === 'dragon';
    const targetRevPull = (isVehicleCam && this.speed < -0.5) ? 1 : 0;
    this._reverseCamPull += (targetRevPull - this._reverseCamPull) * (1 - Math.exp(-5.5 * dt));
    if (this._reverseCamPull < 0.0005 && targetRevPull === 0) this._reverseCamPull = 0;

    // Damped jetpack climb, landing & hover-to-forward camera pitch easing (zero-GC, 0 in Photo Mode)
    if (isPhotoMode) {
      this._jetpackCamPitch = 0;
    } else {
      let targetJpCamPitch = 0;
      if (this.mode === 'jetpack' && !this.grounded) {
        if (this.vy > 1.5) {
          targetJpCamPitch += clamp(-this.vy * 0.0085, -0.11, 0);
        } else if (this.altitude < 12 && this.vy < -1.0) {
          targetJpCamPitch += clamp(-this.vy * 0.006 * (1 - this.altitude / 12), 0, 0.075);
        }
        targetJpCamPitch += -0.052 * this._jetpackForwardBlend - 0.04 * this._jetpackDive;
        if (this._isAirBraking) targetJpCamPitch += 0.045;
        targetJpCamPitch = clamp(targetJpCamPitch, -0.14, 0.10);
      }
      this._jetpackCamPitch += (targetJpCamPitch - this._jetpackCamPitch) * (1 - Math.exp(-5.2 * dt));
      if (Math.abs(this._jetpackCamPitch) < 0.0002 && targetJpCamPitch === 0) this._jetpackCamPitch = 0;
    }

    const camRightX = Math.cos(this.camYaw);
    const camRightZ = -Math.sin(this.camYaw);

    const modeBlending = this._camModeBlend < 1;
    let modeBlendS = 1;
    if (modeBlending) {
      this._camModeBlend = Math.min(1, this._camModeBlend + dt / this._camModeDur);
      const u = this._camModeBlend;
      modeBlendS = u * u * (3 - 2 * u);
    }

    if (this.cameraMode === 'firstPerson') {
      const eyeH = this._camEyeYCur;
      this._desiredCam.set(
        this.pos.x + camRightX * this._headBobSway,
        visualY + eyeH + this._headBobY - this._camDip * 0.35,
        this.pos.z + camRightZ * this._headBobSway
      );
      const camGround = this.terrain.getHeight(this._desiredCam.x, this._desiredCam.z) + 0.55;
      if (this._desiredCam.y < camGround) this._desiredCam.y = camGround;

      const fpPitch = clamp(this.camPitch + this._fpStridePitch + this._jetpackCamPitch, -1.35, 1.35);
      const cosP = Math.cos(fpPitch);
      this._lookTarget.set(
        this._desiredCam.x - Math.sin(this.camYaw) * cosP * 18,
        this._desiredCam.y + Math.sin(fpPitch) * 18,
        this._desiredCam.z - Math.cos(this.camYaw) * cosP * 18
      );

      if (modeBlending) {
        this.camera.position.lerpVectors(this._camModeFromPos, this._desiredCam, modeBlendS);
        this._smoothLookAt.lerpVectors(this._camModeFromLook, this._lookTarget, modeBlendS);
        this._camPosVel.set(0, 0, 0);
        this._lookPosVel.set(0, 0, 0);
      } else {
        this.camera.position.lerp(this._desiredCam, 1 - Math.exp(-18.0 * dt));
        this._smoothLookAt.lerp(this._lookTarget, 1 - Math.exp(-20.0 * dt));
      }
      const postFpFloor = this.terrain.getHeight(this.camera.position.x, this.camera.position.z) + 0.55;
      if (this.camera.position.y < postFpFloor) this.camera.position.y = postFpFloor;
    } else if (this.cameraMode === 'shoulder') {
      const pullback = 1 + speedNorm * (boost ? 0.10 : 0.05) + this._camAccelLag * 0.75 + this._reverseCamPull * 0.14;
      const effPitch = clamp(this.camPitch + this._reverseCamPull * 0.06 + this._jetpackCamPitch, -0.1, 1.21);
      const dist = this._camDistCur * 0.52 * this.camZoom * pullback;
      const horiz = Math.cos(effPitch) * dist;
      const vert = Math.sin(effPitch) * dist + this._camHCur * 0.34;

      this._desiredCam.set(
        this.pos.x + Math.sin(this.camYaw) * horiz + camRightX * (0.92 + this._strideBobX),
        visualY + vert + this._strideBobY - this._camDip * 0.45,
        this.pos.z + Math.cos(this.camYaw) * horiz + camRightZ * (0.92 + this._strideBobX)
      );
      this._resolveTerrainCameraClearance(
        this.pos.x + camRightX * 0.58,
        visualY + 1.85,
        this.pos.z + camRightZ * 0.58,
        1.35,
        dt,
        false
      );

      this._lookTarget.set(
        this.pos.x - Math.sin(this.camYaw) * 3.0 + this._camVelLead.x * 0.65 + camRightX * (0.58 - this._camLatShift * 0.55 + this._strideBobX * 0.65),
        visualY + 1.85 + this._strideBobY * 0.65 + this._camVelLead.y * 0.6 - this._camDip * 0.7,
        this.pos.z - Math.cos(this.camYaw) * 3.0 + this._camVelLead.z * 0.65 + camRightZ * (0.58 - this._camLatShift * 0.55 + this._strideBobX * 0.65)
      );

      if (modeBlending) {
        this.camera.position.lerpVectors(this._camModeFromPos, this._desiredCam, modeBlendS);
        this._smoothLookAt.lerpVectors(this._camModeFromLook, this._lookTarget, modeBlendS);
        this._camPosVel.set(0, 0, 0);
        this._lookPosVel.set(0, 0, 0);
        const blendFloor = this._sampleCameraFootprintMax(this.camera.position.x, this.camera.position.z, 0.45) + 0.65;
        if (this.camera.position.y < blendFloor) this.camera.position.y = blendFloor;
      } else {
        // Second-order spring-damper camera follow (tighter over-the-shoulder stiffness)
        const pK = 88;
        const pD = 17.6;
        this._camPosVel.x += ((this._desiredCam.x - this.camera.position.x) * pK - this._camPosVel.x * pD) * sdt;
        this._camPosVel.y += ((this._desiredCam.y - this.camera.position.y) * pK - this._camPosVel.y * pD) * sdt;
        this._camPosVel.z += ((this._desiredCam.z - this.camera.position.z) * pK - this._camPosVel.z * pD) * sdt;
        this.camera.position.x += this._camPosVel.x * sdt;
        this.camera.position.y += this._camPosVel.y * sdt;
        this.camera.position.z += this._camPosVel.z * sdt;

        const postShoulderFloor = this._sampleCameraFootprintMax(this.camera.position.x, this.camera.position.z, 0.45) + 1.0;
        if (this.camera.position.y < postShoulderFloor) {
          this.camera.position.y = postShoulderFloor;
          if (this._camPosVel.y < 0) this._camPosVel.y = 0;
        }

        const lK = 110;
        const lD = 20.0;
        this._lookPosVel.x += ((this._lookTarget.x - this._smoothLookAt.x) * lK - this._lookPosVel.x * lD) * sdt;
        this._lookPosVel.y += ((this._lookTarget.y - this._smoothLookAt.y) * lK - this._lookPosVel.y * lD) * sdt;
        this._lookPosVel.z += ((this._lookTarget.z - this._smoothLookAt.z) * lK - this._lookPosVel.z * lD) * sdt;
        this._smoothLookAt.x += this._lookPosVel.x * sdt;
        this._smoothLookAt.y += this._lookPosVel.y * sdt;
        this._smoothLookAt.z += this._lookPosVel.z * sdt;
      }
    } else {
      const pullback = 1 + speedNorm * (boost ? 0.14 : 0.07) + this._camAccelLag + this._reverseCamPull * 0.14;
      const effPitch = clamp(this.camPitch + this._reverseCamPull * 0.06 + this._jetpackCamPitch, -0.1, 1.21);
      const dist = this._camDistCur * this.camZoom * pullback;
      const horiz = Math.cos(effPitch) * dist;
      const vert = Math.sin(effPitch) * dist + this._camHCur * 0.45;

      this._desiredCam.set(
        this.pos.x + Math.sin(this.camYaw) * horiz - camRightX * this._camLatShift * 0.35 + camRightX * this._strideBobX,
        visualY + vert + this._strideBobY - this._camDip * 0.5,
        this.pos.z + Math.cos(this.camYaw) * horiz - camRightZ * this._camLatShift * 0.35 + camRightZ * this._strideBobX
      );
      this._resolveTerrainCameraClearance(
        this.pos.x,
        visualY + 2.2,
        this.pos.z,
        1.65,
        dt,
        false
      );

      this._lookTarget.set(
        this.pos.x + this._camVelLead.x - camRightX * this._camLatShift * 0.75 + camRightX * this._strideBobX * 0.65,
        visualY + 2.2 + this._strideBobY * 0.65 + this._camVelLead.y - this._camDip,
        this.pos.z + this._camVelLead.z - camRightZ * this._camLatShift * 0.75 + camRightZ * this._strideBobX * 0.65
      );

      if (modeBlending) {
        this.camera.position.lerpVectors(this._camModeFromPos, this._desiredCam, modeBlendS);
        this._smoothLookAt.lerpVectors(this._camModeFromLook, this._lookTarget, modeBlendS);
        this._camPosVel.set(0, 0, 0);
        this._lookPosVel.set(0, 0, 0);
        const blendFloor = this._sampleCameraFootprintMax(this.camera.position.x, this.camera.position.z, 0.45) + 0.65;
        if (this.camera.position.y < blendFloor) this.camera.position.y = blendFloor;
      } else {
        // Second-order spring-damper chase camera follow
        const pK = 68;
        const pD = 15.2;
        this._camPosVel.x += ((this._desiredCam.x - this.camera.position.x) * pK - this._camPosVel.x * pD) * sdt;
        this._camPosVel.y += ((this._desiredCam.y - this.camera.position.y) * pK - this._camPosVel.y * pD) * sdt;
        this._camPosVel.z += ((this._desiredCam.z - this.camera.position.z) * pK - this._camPosVel.z * pD) * sdt;
        // Ease the descent near the clearance floor instead of stopping dead on it
        const floorGap = this.camera.position.y - 1.25
          - this._sampleCameraFootprintMax(this.camera.position.x, this.camera.position.z, 0.45);
        this._camPosVel.y = Math.max(this._camPosVel.y, -Math.max(0, floorGap) * 5);
        this.camera.position.x += this._camPosVel.x * sdt;
        this.camera.position.y += this._camPosVel.y * sdt;
        this.camera.position.z += this._camPosVel.z * sdt;

        const postFollowFloor = this._sampleCameraFootprintMax(this.camera.position.x, this.camera.position.z, 0.45) + 1.25;
        if (this.camera.position.y < postFollowFloor) {
          this.camera.position.y = postFollowFloor;
          if (this._camPosVel.y < 0) this._camPosVel.y = 0;
        }

        const lK = 92;
        const lD = 18.2;
        this._lookPosVel.x += ((this._lookTarget.x - this._smoothLookAt.x) * lK - this._lookPosVel.x * lD) * sdt;
        this._lookPosVel.y += ((this._lookTarget.y - this._smoothLookAt.y) * lK - this._lookPosVel.y * lD) * sdt;
        this._lookPosVel.z += ((this._lookTarget.z - this._smoothLookAt.z) * lK - this._lookPosVel.z * lD) * sdt;
        this._smoothLookAt.x += this._lookPosVel.x * sdt;
        this._smoothLookAt.y += this._lookPosVel.y * sdt;
        this._smoothLookAt.z += this._lookPosVel.z * sdt;
      }
    }

    this._syncFirstPersonVisibility();

    // Jetpack full-boost deterministic camera micro-shake (strictly 0 in Photo Mode, grounded, or non-boost)
    const jpBoostShakeTarget = (this.mode === 'jetpack' && !this.grounded && boost && !brakingAir && !isPhotoMode) ? 1 : 0;
    if (isPhotoMode) {
      this._jpShakeBlend = 0;
    } else {
      const jpShakeRate = jpBoostShakeTarget > this._jpShakeBlend ? 6.5 : 14.0;
      this._jpShakeBlend += (jpBoostShakeTarget - this._jpShakeBlend) * (1 - Math.exp(-jpShakeRate * dt));
      if (this._jpShakeBlend < 0.0005 && jpBoostShakeTarget === 0) this._jpShakeBlend = 0;
    }

    let jpShakeRoll = 0;
    if (this._jpShakeBlend > 0 && !isPhotoMode) {
      const shakeScale = this._jpShakeBlend * clamp(this._jetpackAirspeedNorm, 0.35, 1);
      const shakeX = (Math.sin(t * 43) * 0.6 + Math.sin(t * 67 + 1.3) * 0.4) * 0.028 * shakeScale;
      const shakeY = (Math.sin(t * 53 + 2.1) * 0.6 + Math.sin(t * 79 + 0.7) * 0.4) * 0.022 * shakeScale;
      jpShakeRoll = (Math.sin(t * 47 + 0.8) * 0.6 + Math.sin(t * 73 + 2.4) * 0.4) * 0.0045 * shakeScale;
      this.camera.position.x += camRightX * shakeX;
      this.camera.position.z += camRightZ * shakeX;
      this.camera.position.y += shakeY;
      const minShakeFloor = this.cameraMode === 'firstPerson'
        ? this.terrain.getHeight(this.camera.position.x, this.camera.position.z) + 0.55
        : this._sampleCameraFootprintMax(this.camera.position.x, this.camera.position.z, 0.45)
          + (this.cameraMode === 'shoulder' ? 1.0 : 1.25);
      if (this.camera.position.y < minShakeFloor) this.camera.position.y = minShakeFloor;
    }

    // Subtle banking tilt in jetpack / dragon / bike turns, zeroed in walk/idle
    const canBankCam = this.mode === 'jetpack' || this.mode === 'dragon' || this.mode === 'bike';
    let targetCamRoll = 0;
    if (this.mode === 'jetpack') {
      if (!isPhotoMode) {
        const jpMaxCamRoll = 0.045 + 0.045 * this._jetpackAirspeedNorm;
        const turnBank = clamp(-turn * (0.3 + speedNorm * 0.7) * jpMaxCamRoll, -jpMaxCamRoll, jpMaxCamRoll);
        const cruiseAltFactor = smoothstep(2.2, 9.5, this.altitude);
        const horizonRoll = this.grounded
          ? 0
          : -this._roll * cruiseAltFactor * this._jetpackAirspeedNorm * 0.16;
        targetCamRoll = clamp(turnBank * 0.55 + horizonRoll, -0.11, 0.11);
      }
    } else if (canBankCam) {
      targetCamRoll = clamp(-turn * (0.3 + speedNorm * 0.7) * 0.045, -0.045, 0.045);
    }
    this._camRoll += (targetCamRoll - this._camRoll) * (1 - Math.exp(-6.0 * dt));

    this.camera.lookAt(this._smoothLookAt);
    const totalCamRoll = this._camRoll + jpShakeRoll + (isPhotoMode ? 0 : this._fpStrideRoll + this._otsStrideRoll);
    if (Math.abs(totalCamRoll) > 0.0002) {
      this.camera.rotateZ(totalCamRoll);
    }
  }
}
