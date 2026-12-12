/** FiveM build data (batch 70): framework resource bundles and known GTA
 * model/weapon/ped names, extracted as data from the gtatools.net download
 * and used by the native reimplementation in FivemBuildTools.tsx. */

export interface BundleResource { name: string; group: string; on?: boolean; locked?: boolean; needs?: string[]; hint?: string }
export interface FrameworkBundle { label: string; game: string; dbName: string; hint: string; roles: Array<{ id: string; label: string; principal: string }>; resources: BundleResource[] }

export const FRAMEWORK_BUNDLES: Record<string, FrameworkBundle> = {
 "qbcore": {
  "label": "QBCore",
  "game": "gta5",
  "dbName": "qbcore",
  "hint": "qb-core with the standard qb-* resources.",
  "roles": [
   {
    "id": "god",
    "label": "God",
    "principal": "qbcore.god"
   },
   {
    "id": "admin",
    "label": "Admin",
    "principal": "qbcore.admin"
   },
   {
    "id": "mod",
    "label": "Mod",
    "principal": "qbcore.mod"
   }
  ],
  "resources": [
   {
    "name": "mapmanager",
    "group": "Cfx base",
    "on": true,
    "locked": false,
    "needs": [],
    "hint": "Loads maps and game types"
   },
   {
    "name": "chat",
    "group": "Cfx base",
    "on": true,
    "locked": false,
    "needs": []
   },
   {
    "name": "spawnmanager",
    "group": "Cfx base",
    "on": true,
    "locked": false,
    "needs": []
   },
   {
    "name": "sessionmanager",
    "group": "Cfx base",
    "on": true,
    "locked": false,
    "needs": []
   },
   {
    "name": "basic-gamemode",
    "group": "Cfx base",
    "on": true,
    "locked": false,
    "needs": []
   },
   {
    "name": "hardcap",
    "group": "Cfx base",
    "on": true,
    "locked": false,
    "needs": [],
    "hint": "Enforces sv_maxclients"
   },
   {
    "name": "baseevents",
    "group": "Cfx base",
    "on": true,
    "locked": false,
    "needs": [],
    "hint": "Death and vehicle events many scripts listen to"
   },
   {
    "name": "rconlog",
    "group": "Cfx base",
    "on": false,
    "locked": false,
    "needs": [],
    "hint": "Logs RCON commands"
   },
   {
    "name": "playernames",
    "group": "Cfx base",
    "on": false,
    "locked": false,
    "needs": [],
    "hint": "Names above heads"
   },
   {
    "name": "oxmysql",
    "group": "Database and libraries",
    "on": false,
    "locked": true,
    "needs": [],
    "hint": "MySQL driver"
   },
   {
    "name": "ox_lib",
    "group": "Database and libraries",
    "on": true,
    "locked": false,
    "needs": [],
    "hint": "UI and utility library many scripts use"
   },
   {
    "name": "PolyZone",
    "group": "Database and libraries",
    "on": true,
    "locked": false,
    "needs": [],
    "hint": "Zones for qb-target and job scripts"
   },
   {
    "name": "qb-core",
    "group": "Core",
    "on": false,
    "locked": true,
    "needs": [
     "oxmysql"
    ]
   },
   {
    "name": "qb-multicharacter",
    "group": "Core",
    "on": true,
    "locked": false,
    "needs": [
     "qb-spawn"
    ]
   },
   {
    "name": "qb-spawn",
    "group": "Core",
    "on": true,
    "locked": false,
    "needs": []
   },
   {
    "name": "qb-apartments",
    "group": "Core",
    "on": true,
    "locked": false,
    "needs": [],
    "hint": "Starter apartments for new characters"
   },
   {
    "name": "qb-inventory",
    "group": "Player",
    "on": true,
    "locked": false,
    "needs": []
   },
   {
    "name": "qb-clothing",
    "group": "Player",
    "on": true,
    "locked": false,
    "needs": []
   },
   {
    "name": "qb-hud",
    "group": "Player",
    "on": true,
    "locked": false,
    "needs": []
   },
   {
    "name": "qb-phone",
    "group": "Player",
    "on": true,
    "locked": false,
    "needs": []
   },
   {
    "name": "qb-banking",
    "group": "Player",
    "on": true,
    "locked": false,
    "needs": []
   },
   {
    "name": "qb-target",
    "group": "Interaction",
    "on": true,
    "locked": false,
    "needs": [
     "PolyZone"
    ]
   },
   {
    "name": "qb-menu",
    "group": "Interaction",
    "on": true,
    "locked": false,
    "needs": []
   },
   {
    "name": "qb-input",
    "group": "Interaction",
    "on": true,
    "locked": false,
    "needs": []
   },
   {
    "name": "qb-radialmenu",
    "group": "Interaction",
    "on": true,
    "locked": false,
    "needs": []
   },
   {
    "name": "qb-garages",
    "group": "Vehicles",
    "on": true,
    "locked": false,
    "needs": []
   },
   {
    "name": "qb-vehicleshop",
    "group": "Vehicles",
    "on": true,
    "locked": false,
    "needs": []
   },
   {
    "name": "qb-vehiclekeys",
    "group": "Vehicles",
    "on": true,
    "locked": false,
    "needs": []
   },
   {
    "name": "LegacyFuel",
    "group": "Vehicles",
    "on": true,
    "locked": false,
    "needs": []
   },
   {
    "name": "qb-policejob",
    "group": "Jobs",
    "on": true,
    "locked": false,
    "needs": []
   },
   {
    "name": "qb-ambulancejob",
    "group": "Jobs",
    "on": true,
    "locked": false,
    "needs": []
   },
   {
    "name": "qb-mechanicjob",
    "group": "Jobs",
    "on": true,
    "locked": false,
    "needs": []
   },
   {
    "name": "qb-taxijob",
    "group": "Jobs",
    "on": false,
    "locked": false,
    "needs": []
   },
   {
    "name": "qb-management",
    "group": "Jobs",
    "on": true,
    "locked": false,
    "needs": [],
    "hint": "Boss menus and society money"
   },
   {
    "name": "qb-cityhall",
    "group": "Jobs",
    "on": true,
    "locked": false,
    "needs": []
   },
   {
    "name": "qb-weathersync",
    "group": "World",
    "on": true,
    "locked": false,
    "needs": []
   },
   {
    "name": "qb-doorlock",
    "group": "World",
    "on": true,
    "locked": false,
    "needs": []
   },
   {
    "name": "qb-smallresources",
    "group": "World",
    "on": true,
    "locked": false,
    "needs": []
   },
   {
    "name": "qb-shops",
    "group": "World",
    "on": true,
    "locked": false,
    "needs": []
   },
   {
    "name": "qb-weapons",
    "group": "World",
    "on": true,
    "locked": false,
    "needs": []
   },
   {
    "name": "qb-adminmenu",
    "group": "Admin",
    "on": true,
    "locked": false,
    "needs": []
   },
   {
    "name": "qb-scoreboard",
    "group": "Admin",
    "on": false,
    "locked": false,
    "needs": []
   },
   {
    "name": "pma-voice",
    "group": "Voice and extras",
    "on": true,
    "locked": false,
    "needs": [],
    "hint": "Proximity voice and radio"
   },
   {
    "name": "screenshot-basic",
    "group": "Voice and extras",
    "on": true,
    "locked": false,
    "needs": [],
    "hint": "Screenshots for phones and anticheat"
   },
   {
    "name": "bob74_ipl",
    "group": "Voice and extras",
    "on": true,
    "locked": false,
    "needs": [],
    "hint": "Loads interiors (IPLs) for your game build"
   }
  ]
 },
 "qbox": {
  "label": "Qbox",
  "game": "gta5",
  "dbName": "qbox",
  "hint": "qbx_core with ox_lib, ox_inventory and ox_target.",
  "roles": [
   {
    "id": "admin",
    "label": "Admin",
    "principal": "group.admin"
   },
   {
    "id": "mod",
    "label": "Mod",
    "principal": "group.mod"
   },
   {
    "id": "support",
    "label": "Support",
    "principal": "group.support"
   }
  ],
  "resources": [
   {
    "name": "mapmanager",
    "group": "Cfx base",
    "on": true,
    "locked": false,
    "needs": [],
    "hint": "Loads maps and game types"
   },
   {
    "name": "chat",
    "group": "Cfx base",
    "on": true,
    "locked": false,
    "needs": []
   },
   {
    "name": "spawnmanager",
    "group": "Cfx base",
    "on": true,
    "locked": false,
    "needs": []
   },
   {
    "name": "sessionmanager",
    "group": "Cfx base",
    "on": true,
    "locked": false,
    "needs": []
   },
   {
    "name": "basic-gamemode",
    "group": "Cfx base",
    "on": true,
    "locked": false,
    "needs": []
   },
   {
    "name": "hardcap",
    "group": "Cfx base",
    "on": true,
    "locked": false,
    "needs": [],
    "hint": "Enforces sv_maxclients"
   },
   {
    "name": "baseevents",
    "group": "Cfx base",
    "on": true,
    "locked": false,
    "needs": [],
    "hint": "Death and vehicle events many scripts listen to"
   },
   {
    "name": "rconlog",
    "group": "Cfx base",
    "on": false,
    "locked": false,
    "needs": [],
    "hint": "Logs RCON commands"
   },
   {
    "name": "playernames",
    "group": "Cfx base",
    "on": false,
    "locked": false,
    "needs": [],
    "hint": "Names above heads"
   },
   {
    "name": "oxmysql",
    "group": "Database and libraries",
    "on": false,
    "locked": true,
    "needs": [],
    "hint": "MySQL driver"
   },
   {
    "name": "ox_lib",
    "group": "Database and libraries",
    "on": false,
    "locked": true,
    "needs": []
   },
   {
    "name": "qbx_core",
    "group": "Core",
    "on": false,
    "locked": true,
    "needs": [
     "oxmysql",
     "ox_lib"
    ]
   },
   {
    "name": "ox_target",
    "group": "Core",
    "on": true,
    "locked": false,
    "needs": []
   },
   {
    "name": "ox_inventory",
    "group": "Core",
    "on": true,
    "locked": false,
    "needs": []
   },
   {
    "name": "illenium-appearance",
    "group": "Player",
    "on": true,
    "locked": false,
    "needs": [],
    "hint": "Clothing, barbers and outfits"
   },
   {
    "name": "qbx_spawn",
    "group": "Player",
    "on": true,
    "locked": false,
    "needs": []
   },
   {
    "name": "qbx_properties",
    "group": "Player",
    "on": true,
    "locked": false,
    "needs": [],
    "hint": "Apartments and housing"
   },
   {
    "name": "qbx_hud",
    "group": "Player",
    "on": true,
    "locked": false,
    "needs": []
   },
   {
    "name": "qbx_radialmenu",
    "group": "Player",
    "on": true,
    "locked": false,
    "needs": []
   },
   {
    "name": "npwd",
    "group": "Player",
    "on": true,
    "locked": false,
    "needs": [],
    "hint": "Phone"
   },
   {
    "name": "qbx_npwd",
    "group": "Player",
    "on": true,
    "locked": false,
    "needs": [
     "npwd"
    ]
   },
   {
    "name": "qbx_vehiclekeys",
    "group": "Vehicles",
    "on": true,
    "locked": false,
    "needs": []
   },
   {
    "name": "qbx_garages",
    "group": "Vehicles",
    "on": true,
    "locked": false,
    "needs": []
   },
   {
    "name": "qbx_vehicleshop",
    "group": "Vehicles",
    "on": true,
    "locked": false,
    "needs": []
   },
   {
    "name": "ox_fuel",
    "group": "Vehicles",
    "on": true,
    "locked": false,
    "needs": []
   },
   {
    "name": "qbx_police",
    "group": "Jobs",
    "on": true,
    "locked": false,
    "needs": []
   },
   {
    "name": "qbx_medical",
    "group": "Jobs",
    "on": true,
    "locked": false,
    "needs": [],
    "hint": "Death, injuries and revives"
   },
   {
    "name": "qbx_ambulancejob",
    "group": "Jobs",
    "on": true,
    "locked": false,
    "needs": [
     "qbx_medical"
    ]
   },
   {
    "name": "qbx_mechanicjob",
    "group": "Jobs",
    "on": false,
    "locked": false,
    "needs": []
   },
   {
    "name": "qbx_management",
    "group": "Jobs",
    "on": true,
    "locked": false,
    "needs": [],
    "hint": "Boss menus and society money"
   },
   {
    "name": "qbx_cityhall",
    "group": "Jobs",
    "on": true,
    "locked": false,
    "needs": []
   },
   {
    "name": "ox_doorlock",
    "group": "World",
    "on": true,
    "locked": false,
    "needs": []
   },
   {
    "name": "qbx_smallresources",
    "group": "World",
    "on": true,
    "locked": false,
    "needs": []
   },
   {
    "name": "qbx_density",
    "group": "World",
    "on": false,
    "locked": false,
    "needs": [],
    "hint": "Traffic and ped density"
   },
   {
    "name": "qbx_adminmenu",
    "group": "Admin",
    "on": true,
    "locked": false,
    "needs": []
   },
   {
    "name": "qbx_scoreboard",
    "group": "Admin",
    "on": false,
    "locked": false,
    "needs": []
   },
   {
    "name": "pma-voice",
    "group": "Voice and extras",
    "on": true,
    "locked": false,
    "needs": [],
    "hint": "Proximity voice and radio"
   },
   {
    "name": "screenshot-basic",
    "group": "Voice and extras",
    "on": true,
    "locked": false,
    "needs": [],
    "hint": "Screenshots for phones and anticheat"
   },
   {
    "name": "bob74_ipl",
    "group": "Voice and extras",
    "on": true,
    "locked": false,
    "needs": [],
    "hint": "Loads interiors (IPLs) for your game build"
   }
  ]
 },
 "esx": {
  "label": "ESX",
  "game": "gta5",
  "dbName": "es_extended",
  "hint": "ESX Legacy core with the official add-ons.",
  "roles": [
   {
    "id": "admin",
    "label": "Admin",
    "principal": "group.admin"
   }
  ],
  "resources": [
   {
    "name": "mapmanager",
    "group": "Cfx base",
    "on": true,
    "locked": false,
    "needs": [],
    "hint": "Loads maps and game types"
   },
   {
    "name": "chat",
    "group": "Cfx base",
    "on": true,
    "locked": false,
    "needs": []
   },
   {
    "name": "spawnmanager",
    "group": "Cfx base",
    "on": true,
    "locked": false,
    "needs": []
   },
   {
    "name": "sessionmanager",
    "group": "Cfx base",
    "on": true,
    "locked": false,
    "needs": []
   },
   {
    "name": "basic-gamemode",
    "group": "Cfx base",
    "on": true,
    "locked": false,
    "needs": []
   },
   {
    "name": "hardcap",
    "group": "Cfx base",
    "on": true,
    "locked": false,
    "needs": [],
    "hint": "Enforces sv_maxclients"
   },
   {
    "name": "baseevents",
    "group": "Cfx base",
    "on": true,
    "locked": false,
    "needs": [],
    "hint": "Death and vehicle events many scripts listen to"
   },
   {
    "name": "rconlog",
    "group": "Cfx base",
    "on": false,
    "locked": false,
    "needs": [],
    "hint": "Logs RCON commands"
   },
   {
    "name": "playernames",
    "group": "Cfx base",
    "on": false,
    "locked": false,
    "needs": [],
    "hint": "Names above heads"
   },
   {
    "name": "oxmysql",
    "group": "Database and libraries",
    "on": false,
    "locked": true,
    "needs": [],
    "hint": "MySQL driver"
   },
   {
    "name": "esx_lib",
    "group": "Database and libraries",
    "on": false,
    "locked": true,
    "needs": []
   },
   {
    "name": "es_extended",
    "group": "Core",
    "on": false,
    "locked": true,
    "needs": [
     "oxmysql",
     "esx_lib"
    ]
   },
   {
    "name": "cron",
    "group": "Core",
    "on": true,
    "locked": false,
    "needs": []
   },
   {
    "name": "esx_menu_default",
    "group": "Core",
    "on": true,
    "locked": false,
    "needs": []
   },
   {
    "name": "esx_menu_dialog",
    "group": "Core",
    "on": true,
    "locked": false,
    "needs": []
   },
   {
    "name": "esx_menu_list",
    "group": "Core",
    "on": true,
    "locked": false,
    "needs": []
   },
   {
    "name": "esx_context",
    "group": "Core",
    "on": true,
    "locked": false,
    "needs": []
   },
   {
    "name": "esx_notify",
    "group": "Core",
    "on": true,
    "locked": false,
    "needs": []
   },
   {
    "name": "esx_textui",
    "group": "Core",
    "on": true,
    "locked": false,
    "needs": []
   },
   {
    "name": "esx_progressbar",
    "group": "Core",
    "on": true,
    "locked": false,
    "needs": []
   },
   {
    "name": "esx_identity",
    "group": "Core",
    "on": true,
    "locked": false,
    "needs": []
   },
   {
    "name": "esx_multicharacter",
    "group": "Core",
    "on": true,
    "locked": false,
    "needs": []
   },
   {
    "name": "skinchanger",
    "group": "Core",
    "on": true,
    "locked": false,
    "needs": []
   },
   {
    "name": "esx_skin",
    "group": "Core",
    "on": true,
    "locked": false,
    "needs": [
     "skinchanger"
    ]
   },
   {
    "name": "esx_loadingscreen",
    "group": "Core",
    "on": true,
    "locked": false,
    "needs": []
   },
   {
    "name": "esx_inventory",
    "group": "Core",
    "on": true,
    "locked": false,
    "needs": []
   },
   {
    "name": "esx_addonaccount",
    "group": "Society and money",
    "on": true,
    "locked": false,
    "needs": []
   },
   {
    "name": "esx_addoninventory",
    "group": "Society and money",
    "on": true,
    "locked": false,
    "needs": []
   },
   {
    "name": "esx_datastore",
    "group": "Society and money",
    "on": true,
    "locked": false,
    "needs": []
   },
   {
    "name": "esx_license",
    "group": "Society and money",
    "on": true,
    "locked": false,
    "needs": []
   },
   {
    "name": "esx_billing",
    "group": "Society and money",
    "on": true,
    "locked": false,
    "needs": []
   },
   {
    "name": "esx_society",
    "group": "Society and money",
    "on": true,
    "locked": false,
    "needs": [
     "esx_addonaccount",
     "esx_addoninventory",
     "esx_datastore"
    ]
   },
   {
    "name": "esx_banking",
    "group": "Society and money",
    "on": true,
    "locked": false,
    "needs": []
   },
   {
    "name": "esx_status",
    "group": "Player",
    "on": true,
    "locked": false,
    "needs": []
   },
   {
    "name": "esx_basicneeds",
    "group": "Player",
    "on": true,
    "locked": false,
    "needs": [
     "esx_status"
    ]
   },
   {
    "name": "esx_hud",
    "group": "Player",
    "on": true,
    "locked": false,
    "needs": []
   },
   {
    "name": "esx_policejob",
    "group": "Jobs",
    "on": true,
    "locked": false,
    "needs": [
     "esx_society"
    ]
   },
   {
    "name": "esx_ambulancejob",
    "group": "Jobs",
    "on": true,
    "locked": false,
    "needs": [
     "esx_society"
    ]
   },
   {
    "name": "esx_mechanicjob",
    "group": "Jobs",
    "on": true,
    "locked": false,
    "needs": [
     "esx_society"
    ]
   },
   {
    "name": "esx_taxijob",
    "group": "Jobs",
    "on": false,
    "locked": false,
    "needs": [
     "esx_society"
    ]
   },
   {
    "name": "esx_joblisting",
    "group": "Jobs",
    "on": true,
    "locked": false,
    "needs": []
   },
   {
    "name": "esx_vehicleshop",
    "group": "World",
    "on": true,
    "locked": false,
    "needs": []
   },
   {
    "name": "esx_garage",
    "group": "World",
    "on": true,
    "locked": false,
    "needs": []
   },
   {
    "name": "esx_property",
    "group": "World",
    "on": true,
    "locked": false,
    "needs": []
   },
   {
    "name": "esx_shops",
    "group": "World",
    "on": true,
    "locked": false,
    "needs": []
   },
   {
    "name": "esx_weaponshop",
    "group": "World",
    "on": false,
    "locked": false,
    "needs": [
     "esx_license"
    ]
   },
   {
    "name": "esx_adminmenu",
    "group": "Admin",
    "on": true,
    "locked": false,
    "needs": []
   },
   {
    "name": "pma-voice",
    "group": "Voice and extras",
    "on": true,
    "locked": false,
    "needs": [],
    "hint": "Proximity voice and radio"
   },
   {
    "name": "screenshot-basic",
    "group": "Voice and extras",
    "on": true,
    "locked": false,
    "needs": [],
    "hint": "Screenshots for phones and anticheat"
   },
   {
    "name": "bob74_ipl",
    "group": "Voice and extras",
    "on": true,
    "locked": false,
    "needs": [],
    "hint": "Loads interiors (IPLs) for your game build"
   }
  ]
 },
 "vorp": {
  "label": "VORP (RedM)",
  "game": "rdr3",
  "dbName": "vorp",
  "hint": "RedM server with VORP Core.",
  "roles": [
   {
    "id": "admin",
    "label": "Admin",
    "principal": "group.admin"
   }
  ],
  "resources": [
   {
    "name": "mapmanager",
    "group": "Cfx base",
    "on": true,
    "locked": false,
    "needs": []
   },
   {
    "name": "chat",
    "group": "Cfx base",
    "on": true,
    "locked": false,
    "needs": []
   },
   {
    "name": "spawnmanager",
    "group": "Cfx base",
    "on": true,
    "locked": false,
    "needs": []
   },
   {
    "name": "redm-map-one",
    "group": "Cfx base",
    "on": true,
    "locked": false,
    "needs": [],
    "hint": "The RedM map"
   },
   {
    "name": "hardcap",
    "group": "Cfx base",
    "on": true,
    "locked": false,
    "needs": []
   },
   {
    "name": "pma-voice",
    "group": "Cfx base",
    "on": true,
    "locked": false,
    "needs": [],
    "hint": "Proximity voice"
   },
   {
    "name": "oxmysql",
    "group": "Database and libraries",
    "on": false,
    "locked": true,
    "needs": []
   },
   {
    "name": "weathersync",
    "group": "Database and libraries",
    "on": true,
    "locked": false,
    "needs": []
   },
   {
    "name": "PolyZone",
    "group": "Database and libraries",
    "on": true,
    "locked": false,
    "needs": []
   },
   {
    "name": "vorp_menu",
    "group": "Core",
    "on": false,
    "locked": true,
    "needs": []
   },
   {
    "name": "vorp_lib",
    "group": "Core",
    "on": false,
    "locked": true,
    "needs": []
   },
   {
    "name": "vorp_core",
    "group": "Core",
    "on": false,
    "locked": true,
    "needs": [
     "oxmysql"
    ]
   },
   {
    "name": "vorp_inputs",
    "group": "Core",
    "on": true,
    "locked": false,
    "needs": []
   },
   {
    "name": "vorp_progressbar",
    "group": "Core",
    "on": true,
    "locked": false,
    "needs": []
   },
   {
    "name": "vorp_inventory",
    "group": "Core",
    "on": true,
    "locked": false,
    "needs": []
   },
   {
    "name": "vorp_character",
    "group": "Core",
    "on": true,
    "locked": false,
    "needs": []
   },
   {
    "name": "vorp_utils",
    "group": "Core",
    "on": true,
    "locked": false,
    "needs": []
   },
   {
    "name": "vorp_admin",
    "group": "Admin",
    "on": true,
    "locked": false,
    "needs": []
   },
   {
    "name": "vorp_metabolism",
    "group": "Player",
    "on": true,
    "locked": false,
    "needs": []
   },
   {
    "name": "vorp_banking",
    "group": "Player",
    "on": true,
    "locked": false,
    "needs": []
   },
   {
    "name": "vorp_stables",
    "group": "Player",
    "on": true,
    "locked": false,
    "needs": []
   },
   {
    "name": "vorp_barbershop",
    "group": "Player",
    "on": true,
    "locked": false,
    "needs": []
   },
   {
    "name": "vorp_walkanim",
    "group": "Player",
    "on": false,
    "locked": false,
    "needs": []
   },
   {
    "name": "vorp_doorlocks",
    "group": "World",
    "on": true,
    "locked": false,
    "needs": []
   },
   {
    "name": "vorp_stores",
    "group": "World",
    "on": true,
    "locked": false,
    "needs": []
   },
   {
    "name": "vorp_housing",
    "group": "World",
    "on": false,
    "locked": false,
    "needs": []
   },
   {
    "name": "vorp_crafting",
    "group": "World",
    "on": true,
    "locked": false,
    "needs": []
   },
   {
    "name": "vorp_hunting",
    "group": "World",
    "on": true,
    "locked": false,
    "needs": []
   },
   {
    "name": "vorp_fishing",
    "group": "World",
    "on": false,
    "locked": false,
    "needs": []
   },
   {
    "name": "vorp_police",
    "group": "Jobs",
    "on": true,
    "locked": false,
    "needs": []
   },
   {
    "name": "vorp_medic",
    "group": "Jobs",
    "on": true,
    "locked": false,
    "needs": []
   },
   {
    "name": "vorp_billing",
    "group": "Jobs",
    "on": false,
    "locked": false,
    "needs": []
   },
   {
    "name": "vorp_paycheck",
    "group": "Jobs",
    "on": false,
    "locked": false,
    "needs": []
   }
  ]
 },
 "standalone": {
  "label": "Standalone",
  "game": "gta5",
  "dbName": "fivem",
  "hint": "No framework: freeroam, racing, drift or PvP.",
  "roles": [
   {
    "id": "admin",
    "label": "Admin",
    "principal": "group.admin"
   },
   {
    "id": "moderator",
    "label": "Moderator",
    "principal": "group.moderator"
   }
  ],
  "resources": [
   {
    "name": "mapmanager",
    "group": "Cfx base",
    "on": true,
    "locked": false,
    "needs": [],
    "hint": "Loads maps and game types"
   },
   {
    "name": "chat",
    "group": "Cfx base",
    "on": true,
    "locked": false,
    "needs": []
   },
   {
    "name": "spawnmanager",
    "group": "Cfx base",
    "on": true,
    "locked": false,
    "needs": []
   },
   {
    "name": "sessionmanager",
    "group": "Cfx base",
    "on": true,
    "locked": false,
    "needs": []
   },
   {
    "name": "basic-gamemode",
    "group": "Cfx base",
    "on": true,
    "locked": false,
    "needs": []
   },
   {
    "name": "hardcap",
    "group": "Cfx base",
    "on": true,
    "locked": false,
    "needs": [],
    "hint": "Enforces sv_maxclients"
   },
   {
    "name": "baseevents",
    "group": "Cfx base",
    "on": true,
    "locked": false,
    "needs": [],
    "hint": "Death and vehicle events many scripts listen to"
   },
   {
    "name": "rconlog",
    "group": "Cfx base",
    "on": false,
    "locked": false,
    "needs": [],
    "hint": "Logs RCON commands"
   },
   {
    "name": "playernames",
    "group": "Cfx base",
    "on": false,
    "locked": false,
    "needs": [],
    "hint": "Names above heads"
   },
   {
    "name": "oxmysql",
    "group": "Database and libraries",
    "on": false,
    "locked": false,
    "needs": [],
    "hint": "Only if a script stores data"
   },
   {
    "name": "ox_lib",
    "group": "Database and libraries",
    "on": false,
    "locked": false,
    "needs": []
   },
   {
    "name": "PolyZone",
    "group": "Database and libraries",
    "on": false,
    "locked": false,
    "needs": []
   },
   {
    "name": "vMenu",
    "group": "Gameplay",
    "on": true,
    "locked": false,
    "needs": [],
    "hint": "Trainer and admin menu (uses ACE permissions)"
   },
   {
    "name": "pma-voice",
    "group": "Voice and extras",
    "on": true,
    "locked": false,
    "needs": [],
    "hint": "Proximity voice and radio"
   },
   {
    "name": "screenshot-basic",
    "group": "Voice and extras",
    "on": true,
    "locked": false,
    "needs": [],
    "hint": "Screenshots for phones and anticheat"
   },
   {
    "name": "bob74_ipl",
    "group": "Voice and extras",
    "on": true,
    "locked": false,
    "needs": [],
    "hint": "Loads interiors (IPLs) for your game build"
   }
  ]
 }
};

export const KNOWN_HASH_NAMES: Record<string, string[]> = {
 "weapon": [
  "weapon_unarmed",
  "weapon_knife",
  "weapon_nightstick",
  "weapon_hammer",
  "weapon_bat",
  "weapon_golfclub",
  "weapon_crowbar",
  "weapon_bottle",
  "weapon_dagger",
  "weapon_hatchet",
  "weapon_knuckle",
  "weapon_machete",
  "weapon_flashlight",
  "weapon_switchblade",
  "weapon_poolcue",
  "weapon_wrench",
  "weapon_battleaxe",
  "weapon_stone_hatchet",
  "weapon_pistol",
  "weapon_pistol_mk2",
  "weapon_combatpistol",
  "weapon_appistol",
  "weapon_pistol50",
  "weapon_snspistol",
  "weapon_snspistol_mk2",
  "weapon_heavypistol",
  "weapon_vintagepistol",
  "weapon_marksmanpistol",
  "weapon_revolver",
  "weapon_revolver_mk2",
  "weapon_doubleaction",
  "weapon_ceramicpistol",
  "weapon_navyrevolver",
  "weapon_gadgetpistol",
  "weapon_stungun",
  "weapon_flaregun",
  "weapon_raypistol",
  "weapon_microsmg",
  "weapon_smg",
  "weapon_smg_mk2",
  "weapon_assaultsmg",
  "weapon_combatpdw",
  "weapon_machinepistol",
  "weapon_minismg",
  "weapon_raycarbine",
  "weapon_pumpshotgun",
  "weapon_pumpshotgun_mk2",
  "weapon_sawnoffshotgun",
  "weapon_assaultshotgun",
  "weapon_bullpupshotgun",
  "weapon_musket",
  "weapon_heavyshotgun",
  "weapon_dbshotgun",
  "weapon_autoshotgun",
  "weapon_combatshotgun",
  "weapon_assaultrifle",
  "weapon_assaultrifle_mk2",
  "weapon_carbinerifle",
  "weapon_carbinerifle_mk2",
  "weapon_advancedrifle",
  "weapon_specialcarbine",
  "weapon_specialcarbine_mk2",
  "weapon_bullpuprifle",
  "weapon_bullpuprifle_mk2",
  "weapon_compactrifle",
  "weapon_militaryrifle",
  "weapon_heavyrifle",
  "weapon_tacticalrifle",
  "weapon_mg",
  "weapon_combatmg",
  "weapon_combatmg_mk2",
  "weapon_gusenberg",
  "weapon_sniperrifle",
  "weapon_heavysniper",
  "weapon_heavysniper_mk2",
  "weapon_marksmanrifle",
  "weapon_marksmanrifle_mk2",
  "weapon_precisionrifle",
  "weapon_rpg",
  "weapon_grenadelauncher",
  "weapon_grenadelauncher_smoke",
  "weapon_minigun",
  "weapon_firework",
  "weapon_railgun",
  "weapon_hominglauncher",
  "weapon_compactlauncher",
  "weapon_rayminigun",
  "weapon_emplauncher",
  "weapon_grenade",
  "weapon_bzgas",
  "weapon_molotov",
  "weapon_stickybomb",
  "weapon_proxmine",
  "weapon_snowball",
  "weapon_pipebomb",
  "weapon_ball",
  "weapon_smokegrenade",
  "weapon_flare",
  "weapon_petrolcan",
  "gadget_parachute",
  "weapon_fireextinguisher",
  "weapon_hazardcan"
 ],
 "component": [
  "COMPONENT_AT_PI_FLSH",
  "COMPONENT_AT_PI_SUPP",
  "COMPONENT_AT_PI_SUPP_02",
  "COMPONENT_AT_AR_FLSH",
  "COMPONENT_AT_AR_SUPP",
  "COMPONENT_AT_AR_SUPP_02",
  "COMPONENT_AT_AR_AFGRIP",
  "COMPONENT_AT_SCOPE_MACRO",
  "COMPONENT_AT_SCOPE_SMALL",
  "COMPONENT_AT_SCOPE_MEDIUM",
  "COMPONENT_AT_SCOPE_LARGE",
  "COMPONENT_PISTOL_CLIP_02",
  "COMPONENT_COMBATPISTOL_CLIP_02",
  "COMPONENT_SMG_CLIP_02",
  "COMPONENT_ASSAULTRIFLE_CLIP_02",
  "COMPONENT_CARBINERIFLE_CLIP_02",
  "COMPONENT_ADVANCEDRIFLE_CLIP_02",
  "COMPONENT_SPECIALCARBINE_CLIP_02",
  "COMPONENT_BULLPUPRIFLE_CLIP_02",
  "COMPONENT_PUMPSHOTGUN_CLIP_01"
 ],
 "ped": [
  "mp_m_freemode_01",
  "mp_f_freemode_01",
  "player_zero",
  "player_one",
  "player_two",
  "a_m_m_business_01",
  "a_m_y_business_01",
  "a_f_y_business_01",
  "a_m_m_bevhills_01",
  "a_f_y_bevhills_01",
  "a_m_y_hipster_01",
  "a_f_y_hipster_01",
  "a_m_m_skater_01",
  "a_m_y_skater_01",
  "a_m_m_tourist_01",
  "a_f_y_tourist_01",
  "a_m_y_beach_01",
  "a_f_y_beach_01",
  "a_m_m_farmer_01",
  "a_m_m_hillbilly_01",
  "a_m_y_genstreet_01",
  "a_m_m_tramp_01",
  "g_m_y_ballaeast_01",
  "g_m_y_ballaorig_01",
  "g_m_y_famca_01",
  "g_m_y_famdnf_01",
  "g_m_y_mexgoon_01",
  "g_m_y_salvagoon_01",
  "g_m_y_lost_01",
  "g_m_m_armboss_01",
  "g_m_y_korean_01",
  "s_m_y_cop_01",
  "s_f_y_cop_01",
  "s_m_y_sheriff_01",
  "s_f_y_sheriff_01",
  "s_m_y_hwaycop_01",
  "s_m_y_swat_01",
  "s_m_m_paramedic_01",
  "s_m_y_fireman_01",
  "s_m_y_ranger_01",
  "s_m_m_security_01",
  "s_m_y_dealer_01",
  "s_m_m_doctor_01",
  "s_f_y_scrubs_01",
  "s_m_y_chef_01",
  "s_m_m_gardener_01",
  "s_m_y_construct_01",
  "s_m_m_trucker_01",
  "s_m_m_pilot_01",
  "mp_m_shopkeep_01",
  "u_m_m_jewelsec_01",
  "ig_lamardavis",
  "ig_lestercrest",
  "a_c_chop",
  "a_c_husky",
  "a_c_rottweiler",
  "a_c_shepherd",
  "a_c_cat_01",
  "a_c_deer",
  "a_c_boar",
  "a_c_coyote",
  "a_c_mtlion",
  "a_c_cow",
  "a_c_pig",
  "a_c_crow",
  "a_c_seagull",
  "a_c_rabbit_01"
 ],
 "prop": [
  "prop_atm_01",
  "prop_atm_02",
  "prop_atm_03",
  "prop_fleeca_atm",
  "prop_vend_soda_01",
  "prop_vend_soda_02",
  "prop_vend_snak_01",
  "prop_vend_water_01",
  "prop_vend_coffe_01",
  "prop_cs_burger_01",
  "prop_ld_flow_bottle",
  "prop_ecola_can",
  "prop_rolled_sock_02",
  "prop_money_bag_01",
  "prop_cash_pile_01",
  "prop_gold_bar",
  "prop_laptop_01a",
  "prop_npc_phone",
  "prop_amb_phone",
  "prop_cs_phone_01",
  "prop_tool_box_04",
  "prop_cs_cardbox_01",
  "prop_mp_cone_01",
  "prop_roadcone02a",
  "prop_barrier_work05",
  "prop_gas_pump_1a",
  "prop_bin_01a",
  "prop_dumpster_01a",
  "prop_cs_beer_bot_01",
  "prop_cs_ciggy_01",
  "prop_cigar_02",
  "prop_parknmeter_01",
  "prop_bench_01a",
  "prop_beachflag_01",
  "prop_fire_exting_1a",
  "p_amb_coffeecup_01",
  "prop_tv_flat_01"
 ],
 "other": [
  "AMMO_PISTOL",
  "AMMO_SMG",
  "AMMO_RIFLE",
  "AMMO_SHOTGUN",
  "AMMO_SNIPER",
  "AMMO_MG",
  "AMMO_RPG",
  "AMMO_GRENADELAUNCHER",
  "AMMO_STUNGUN",
  "PLAYER",
  "COP",
  "CIVMALE",
  "CIVFEMALE",
  "SECURITY_GUARD",
  "ARMY",
  "AMBIENT_GANG_BALLAS",
  "AMBIENT_GANG_FAMILY",
  "AMBIENT_GANG_MEXICAN",
  "AMBIENT_GANG_LOST",
  "AMBIENT_GANG_SALVA",
  "AMBIENT_GANG_WEICHENG"
 ],
 "vehicle": [
  "adder",
  "autarch",
  "banshee2",
  "bullet",
  "cheetah",
  "cyclone",
  "deveste",
  "emerus",
  "entityxf",
  "entity2",
  "fmj",
  "furia",
  "gp1",
  "infernus",
  "italigtb",
  "italigtb2",
  "krieger",
  "le7b",
  "nero",
  "nero2",
  "osiris",
  "penetrator",
  "pfister811",
  "prototipo",
  "reaper",
  "s80",
  "sc1",
  "sheava",
  "sultanrs",
  "t20",
  "taipan",
  "tempesta",
  "tezeract",
  "thrax",
  "tigon",
  "turismor",
  "tyrant",
  "tyrus",
  "vacca",
  "vagner",
  "visione",
  "voltic",
  "xa21",
  "zentorno",
  "zorrusso",
  "ignus",
  "zeno",
  "torero2",
  "alpha",
  "banshee",
  "bestiagts",
  "blista2",
  "buffalo",
  "buffalo2",
  "carbonizzare",
  "comet2",
  "comet3",
  "comet5",
  "comet6",
  "coquette",
  "coquette4",
  "drafter",
  "elegy",
  "elegy2",
  "feltzer2",
  "flashgt",
  "furoregt",
  "fusilade",
  "futo",
  "gb200",
  "hotring",
  "imorgon",
  "italigto",
  "jester",
  "jester2",
  "jester3",
  "jester4",
  "jugular",
  "khamelion",
  "komoda",
  "kuruma",
  "kuruma2",
  "locust",
  "lynx",
  "massacro",
  "neo",
  "neon",
  "ninef",
  "ninef2",
  "omnis",
  "paragon",
  "pariah",
  "penumbra",
  "penumbra2",
  "raiden",
  "rapidgt",
  "rapidgt2",
  "raptor",
  "revolter",
  "schafter3",
  "schafter4",
  "schlagen",
  "schwarzer",
  "sentinel3",
  "seven70",
  "specter",
  "specter2",
  "streiter",
  "sugoi",
  "sultan",
  "sultan2",
  "sultan3",
  "surano",
  "tampa2",
  "tropos",
  "verlierer2",
  "vstr",
  "zr350",
  "calico",
  "futo2",
  "euros",
  "growler",
  "remus",
  "rt3000",
  "vectre",
  "cypher",
  "tailgater2",
  "previon",
  "blade",
  "buccaneer",
  "buccaneer2",
  "chino",
  "chino2",
  "coquette3",
  "deviant",
  "dominator",
  "dominator2",
  "dominator3",
  "dukes",
  "dukes2",
  "ellie",
  "faction",
  "faction2",
  "faction3",
  "gauntlet",
  "gauntlet2",
  "gauntlet3",
  "gauntlet4",
  "hermes",
  "hotknife",
  "hustler",
  "impaler",
  "lurcher",
  "moonbeam",
  "moonbeam2",
  "nightshade",
  "phoenix",
  "picador",
  "ratloader",
  "ratloader2",
  "ruiner",
  "ruiner2",
  "sabregt",
  "sabregt2",
  "slamvan",
  "slamvan2",
  "slamvan3",
  "stalion",
  "stalion2",
  "tampa",
  "tulip",
  "vamos",
  "vigero",
  "virgo",
  "virgo2",
  "virgo3",
  "voodoo",
  "voodoo2",
  "yosemite",
  "yosemite2",
  "clique",
  "asea",
  "asterope",
  "cog55",
  "cognoscenti",
  "emperor",
  "fugitive",
  "glendale",
  "ingot",
  "intruder",
  "premier",
  "primo",
  "primo2",
  "regina",
  "romero",
  "schafter2",
  "stafford",
  "stanier",
  "stratum",
  "stretch",
  "superd",
  "surge",
  "tailgater",
  "warrener",
  "washington",
  "cinquemila",
  "deity",
  "asbo",
  "blista",
  "brioso",
  "club",
  "dilettante",
  "issi2",
  "kanjo",
  "panto",
  "prairie",
  "rhapsody",
  "weevil",
  "baller",
  "baller2",
  "baller3",
  "bjxl",
  "cavalcade",
  "cavalcade2",
  "contender",
  "dubsta",
  "dubsta2",
  "fq2",
  "granger",
  "gresley",
  "habanero",
  "huntley",
  "landstalker",
  "landstalker2",
  "mesa",
  "novak",
  "patriot",
  "radi",
  "rebla",
  "rocoto",
  "seminole",
  "seminole2",
  "serrano",
  "toros",
  "xls",
  "granger2",
  "jubilee",
  "cogcabrio",
  "exemplar",
  "f620",
  "felon",
  "felon2",
  "jackal",
  "oracle",
  "oracle2",
  "sentinel",
  "sentinel2",
  "windsor",
  "windsor2",
  "zion",
  "zion2",
  "bfinjection",
  "bifta",
  "blazer",
  "brawler",
  "bodhi2",
  "caracara2",
  "dloader",
  "dubsta3",
  "everon",
  "freecrawler",
  "hellion",
  "kalahari",
  "kamacho",
  "mesa3",
  "outlaw",
  "rancherxl",
  "rebel",
  "rebel2",
  "riata",
  "sandking",
  "sandking2",
  "trophytruck",
  "trophytruck2",
  "vagrant",
  "winky",
  "yosemite3",
  "akuma",
  "avarus",
  "bagger",
  "bati",
  "bati2",
  "bf400",
  "carbonrs",
  "chimera",
  "cliffhanger",
  "daemon",
  "daemon2",
  "defiler",
  "diablous",
  "diablous2",
  "double",
  "enduro",
  "esskey",
  "faggio",
  "faggio2",
  "faggio3",
  "fcr",
  "fcr2",
  "gargoyle",
  "hakuchou",
  "hakuchou2",
  "hexer",
  "innovation",
  "lectro",
  "manchez",
  "manchez2",
  "nemesis",
  "nightblade",
  "pcj",
  "ratbike",
  "ruffian",
  "sanchez",
  "sanchez2",
  "sanctus",
  "shotaro",
  "sovereign",
  "stryder",
  "thrust",
  "vader",
  "vindicator",
  "vortex",
  "wolfsbane",
  "zombiea",
  "zombieb",
  "bmx",
  "cruiser",
  "fixter",
  "scorcher",
  "tribike",
  "tribike2",
  "tribike3",
  "ambulance",
  "fbi",
  "fbi2",
  "firetruk",
  "lguard",
  "pbus",
  "police",
  "police2",
  "police3",
  "police4",
  "policeb",
  "policeold1",
  "policeold2",
  "policet",
  "polmav",
  "pranger",
  "predator",
  "riot",
  "riot2",
  "sheriff",
  "sheriff2",
  "airbus",
  "brickade",
  "bus",
  "coach",
  "rallytruck",
  "rentalbus",
  "taxi",
  "tourbus",
  "trash",
  "trash2",
  "benson",
  "biff",
  "hauler",
  "hauler2",
  "mule",
  "mule2",
  "mule3",
  "mule4",
  "packer",
  "phantom",
  "phantom2",
  "phantom3",
  "pounder",
  "pounder2",
  "stockade",
  "bulldozer",
  "cutter",
  "dump",
  "flatbed",
  "guardian",
  "handler",
  "mixer",
  "mixer2",
  "rubble",
  "tiptruck",
  "tiptruck2",
  "airtug",
  "caddy",
  "caddy2",
  "caddy3",
  "docktug",
  "forklift",
  "mower",
  "ripley",
  "sadler",
  "scrap",
  "towtruck",
  "towtruck2",
  "tractor",
  "tractor2",
  "tractor3",
  "utillitruck",
  "utillitruck2",
  "utillitruck3",
  "bison",
  "bison2",
  "bison3",
  "bobcatxl",
  "boxville",
  "boxville2",
  "boxville3",
  "boxville4",
  "burrito",
  "burrito2",
  "burrito3",
  "burrito4",
  "burrito5",
  "camper",
  "gburrito",
  "gburrito2",
  "journey",
  "minivan",
  "minivan2",
  "paradise",
  "pony",
  "pony2",
  "rumpo",
  "rumpo2",
  "rumpo3",
  "speedo",
  "speedo2",
  "surfer",
  "surfer2",
  "taco",
  "youga",
  "youga2",
  "akula",
  "annihilator",
  "buzzard",
  "buzzard2",
  "cargobob",
  "cargobob2",
  "cargobob3",
  "cargobob4",
  "frogger",
  "frogger2",
  "havok",
  "hunter",
  "maverick",
  "savage",
  "seasparrow",
  "skylift",
  "supervolito",
  "supervolito2",
  "swift",
  "swift2",
  "valkyrie",
  "valkyrie2",
  "volatus",
  "alphaz1",
  "avenger",
  "besra",
  "bombushka",
  "cargoplane",
  "cuban800",
  "dodo",
  "duster",
  "howard",
  "hydra",
  "jet",
  "lazer",
  "luxor",
  "luxor2",
  "mammatus",
  "microlight",
  "miljet",
  "mogul",
  "molotok",
  "nimbus",
  "nokota",
  "pyro",
  "rogue",
  "seabreeze",
  "shamal",
  "starling",
  "strikeforce",
  "stunt",
  "titan",
  "tula",
  "velum",
  "velum2",
  "vestra",
  "volatol",
  "dinghy",
  "dinghy2",
  "dinghy3",
  "jetmax",
  "marquis",
  "seashark",
  "seashark2",
  "seashark3",
  "speeder",
  "speeder2",
  "squalo",
  "submersible",
  "submersible2",
  "suntrap",
  "toro",
  "toro2",
  "tropic",
  "tropic2",
  "tug",
  "avisa",
  "kosatka",
  "longfin",
  "patrolboat",
  "apc",
  "barracks",
  "barracks2",
  "barracks3",
  "barrage",
  "chernobog",
  "crusader",
  "halftrack",
  "khanjali",
  "rhino",
  "scarab",
  "thruster",
  "armytanker",
  "armytrailer",
  "baletrailer",
  "boattrailer",
  "docktrailer",
  "freighttrailer",
  "graintrailer",
  "proptrailer",
  "raketrailer",
  "tanker",
  "tanker2",
  "tr2",
  "tr3",
  "tr4",
  "trailerlogs",
  "trailers",
  "trailers2",
  "trailers3",
  "trailers4",
  "trflat",
  "tvtrailer",
  "freight",
  "freightcar",
  "freightcont1",
  "metrotrain",
  "tankercar"
 ]
};
