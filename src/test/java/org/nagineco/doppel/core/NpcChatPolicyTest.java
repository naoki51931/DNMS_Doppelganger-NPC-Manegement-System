package org.nagineco.doppel.core;
import org.junit.jupiter.api.Test;
import java.util.*;
import static org.junit.jupiter.api.Assertions.*;
class NpcChatPolicyTest {
 @Test void priorityAndIsolation() {
  var a=new NpcChatPolicy.Emotion();var b=new NpcChatPolicy.Emotion();
  a.fatigue=100;a.trust=0;
  assertEquals(NpcChatPolicy.Call.NONE,NpcChatPolicy.decide(a,"来て","採掘",Map.of(),Map.of()).call());
  assertEquals(NpcChatPolicy.Call.FORCED,NpcChatPolicy.decide(a,"プレイヤー命令 来て","採掘",Map.of(),Map.of()).call());
  assertEquals(60,b.trust);
  assertEquals("ダイヤは所持2個、保管3個です。",NpcChatPolicy.decide(b,"ダイヤ","採掘",Map.of("diamond",2),Map.of("diamond",3)).reply());
 }
 @Test void boundedHistory(){var h=new ArrayList<NpcChatPolicy.Entry>();for(int i=0;i<600;i++)NpcChatPolicy.remember(h,i,"player","a".repeat(300));assertEquals(500,h.size());assertEquals(100,h.get(0).tick());assertEquals(240,h.get(0).text().length());}
}
