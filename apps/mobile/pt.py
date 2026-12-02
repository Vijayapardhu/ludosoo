import re
p="src/components/game/LudoBoard.tsx"
s=open(p,encoding="utf-8").read()
s=s.replace('stroke="#FFFFFF"\n                        strokeOpacity={0.62}\n                        strokeWidth={0.05}','stroke="#FFFFFF"\n                        strokeOpacity={0.78}\n                        strokeWidth={0.062}')
s=s.replace('stroke="#FFFFFF"\n                    strokeOpacity={0.62}\n                    strokeWidth={0.34}','stroke="#FFFFFF"\n                    strokeOpacity={0.78}\n                    strokeWidth={0.4}')
open(p,"w",encoding="utf-8").write(s)
print(s.count("0.78"))
