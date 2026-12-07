"""Idempotent: add the Paymigo Swift files to the Capacitor iOS project (classic pbxproj) + Face ID usage string."""
import re, plistlib
from pathlib import Path
ROOT = Path(__file__).resolve().parent.parent
p = ROOT / "ios/App/App.xcodeproj/project.pbxproj"
s = p.read_text()
FILES = ["MainViewController.swift", "PaymigoTapToPayPlugin.swift", "TapToPayEngine.swift"]
for i, name in enumerate(FILES):
    fref, bfile = f"BB22C0DE00000000000000{i:02d}", f"BB22C0DE00000000000001{i:02d}"
    if fref in s: continue
    s = s.replace("/* Begin PBXBuildFile section */\n",
        f"/* Begin PBXBuildFile section */\n\t\t{bfile} /* {name} in Sources */ = {{isa = PBXBuildFile; fileRef = {fref} /* {name} */; }};\n", 1)
    s = s.replace("/* Begin PBXFileReference section */\n",
        f"/* Begin PBXFileReference section */\n\t\t{fref} /* {name} */ = {{isa = PBXFileReference; lastKnownFileType = sourcecode.swift; path = {name}; sourceTree = \"<group>\"; }};\n", 1)
    s = re.sub(r"(\n(\t+)[0-9A-F]{24} /\* AppDelegate\.swift \*/,\n)", lambda m: m.group(1) + f"{m.group(2)}{fref} /* {name} */,\n", s, count=1)
    s = re.sub(r"(\n(\t+)[0-9A-F]{24} /\* AppDelegate\.swift in Sources \*/,\n)", lambda m: m.group(1) + f"{m.group(2)}{bfile} /* {name} in Sources */,\n", s, count=1)
p.write_text(s)
print({n: s.count(n) for n in FILES})
ip = ROOT / "ios/App/App/Info.plist"
d = plistlib.loads(ip.read_bytes())
d["NSFaceIDUsageDescription"] = "Use Face ID to unlock Paymigo and approve refunds."
d["PaymigoTapToPayMode"] = "mock"
d["CFBundleDisplayName"] = "Paymigo"
ip.write_bytes(plistlib.dumps(d))
print("Info.plist ok")
