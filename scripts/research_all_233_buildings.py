import asyncio
import json
import os

INVENTORY_PATH = "/home/ubuntu/repos/cornell-3d/scripts/building_inventory.json"
OUT_PATH = "/home/ubuntu/repos/cornell-3d/public/data/building_catalog.json"

with open(INVENTORY_PATH) as f:
    ALL_BUILDINGS = json.load(f)

# Split all 233 named buildings into 8 balanced batches (~29 buildings each)
NUM_BATCHES = 8
BATCHES = [ALL_BUILDINGS[i::NUM_BATCHES] for i in range(NUM_BATCHES)]

SCHEMA = {
    "type": "object",
    "properties": {
        "buildings": {
            "type": "array",
            "items": {
                "type": "object",
                "properties": {
                    "name": {"type": "string"},
                    "wallColor": {"type": "string"},
                    "trimColor": {"type": "string"},
                    "roofColor": {"type": "string"},
                    "roofStyle": {"type": "string"},
                    "stories": {"type": "number"},
                    "windowStyle": {"type": "string"},
                    "hasPortico": {"type": "boolean"},
                    "hasDormers": {"type": "boolean"},
                    "notes": {"type": "string"},
                },
                "required": ["name", "wallColor", "trimColor", "roofColor", "roofStyle", "stories", "windowStyle"],
            },
        }
    },
    "required": ["buildings"],
}


async def research_batch(idx, items):
    names_list = "\n".join(
        f"- {b['name']} (footprint {b['w']}x{b['d']}m, coords x={b['x']}, z={b['z']})"
        for b in items
    )
    prompt = f"""You are an architectural researcher for **CORNELL SIMULATOR** (a 1:1 3D architectural model of Cornell University in Ithaca, NY).

Your job: Research the REAL-LIFE exterior architecture, exact facade colors, roof shape/color, story count, and window style of **EVERY SINGLE BUILDING** in this list ({len(items)} Cornell University buildings):

{names_list}

Use web search (Wikipedia, Wikimedia Commons, Cornell Facilities / Cornell Architecture / Google Street View descriptions) as needed so every building matches its real IRL appearance in Ithaca, NY!
For each building, return an object with:
- `name`: EXACT string from the list above (do not alter spelling!).
- `wallColor`: accurate real-life exterior facade hex color (e.g. Llenroc gray siltstone `#8b887e`, red brick `#9a4337`, Indiana limestone `#d8d1c0`, warm buff stone `#c6b89e`, modern glass/steel `#9eb1c4`, terracotta brick `#a6553e`, dark slate/concrete `#6e7178`, white clapboard/stucco `#e8e5dc`).
- `trimColor`: real trim/cornice/window-frame hex color (e.g. `#d8d3c8` limestone trim, `#2b2e34` dark bronze/steel, `#f2efe9` white wood trim).
- `roofColor`: real roof hex color (e.g. `#464b54` slate, `#7d382c` red clay/terracotta tile, `#527a68` oxidized copper, `#2d3036` dark shingle/membrane, `#b8b2a6` limestone parapet).
- `roofStyle`: one of `"gable"`, `"hip"`, `"mansard"`, `"gothic_steep"`, `"flat_parapet"`, `"barrel"`, `"modern_cantilever"`.
- `stories`: accurate real-world story count (number, e.g. `2`, `3`, `4`, `5`, `7`, `11`).
- `windowStyle`: one of `"roman_arched"`, `"gothic_lancet"`, `"classical_tall"`, `"modern_curtain"`, `"brick_punched"`, `"brutalist_slit"`, `"windowless"`.
- `hasPortico`: boolean (true if building has a prominent columned entrance portico/pediment, e.g. Goldwin Smith, Bailey, Lincoln, etc.).
- `hasDormers`: boolean (true if roof has dormer windows, e.g. Stone Row, Risley, Balch, gothic dorms, fraternities).
- `notes`: brief 1-line architectural note (style + primary real material).

IMPORTANT: Include EVERY SINGLE ONE of the {len(items)} buildings in your returned `buildings` array! Do not skip any building."""

    log(f"Starting architectural research batch {idx + 1}/{NUM_BATCHES} ({len(items)} buildings)")
    res = await agent(
        prompt,
        phase="research-233",
        schema=SCHEMA,
        label=f"batch-{idx + 1}",
        soft_time_limit_minutes=8,
    )
    log(f"Completed batch {idx + 1}: {len(res.get('buildings', []))} buildings cataloged")
    return res.get("buildings", [])


async def main():
    await register_workflow({
        "name": "cornell-233-buildings-catalog",
        "description": "Research real IRL colors, rooflines, stories, and architectural specs for all 233 named Cornell buildings",
        "product": "Cornell 3D Interactive Campus Simulator",
        "soft_time_limit_minutes": 10,
        "phases": [
            {
                "title": "research-233",
                "detail": "Catalog real IRL architectural specs for all 233 named Cornell buildings",
                "labels": [f"batch-{i + 1}" for i in range(NUM_BATCHES)],
            }
        ],
    })
    results = await parallel([(lambda i=i, b=b: research_batch(i, b)) for i, b in enumerate(BATCHES)])
    catalog = {}
    for batch_list in results:
        for entry in batch_list:
            nm = entry.get("name", "").strip()
            if nm:
                catalog[nm] = entry
    os.makedirs(os.path.dirname(OUT_PATH), exist_ok=True)
    with open(OUT_PATH, "w") as f:
        json.dump(catalog, f, indent=2)
    log(f"Wrote {OUT_PATH} with {len(catalog)} / {len(ALL_BUILDINGS)} named Cornell buildings!")


asyncio.run(main())
