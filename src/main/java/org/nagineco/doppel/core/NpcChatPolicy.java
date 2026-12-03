package org.nagineco.doppel.core;

import java.util.Map;
import java.util.ArrayList;
import java.util.List;

/** Engine-neutral Java adapter policy matching the portable browser policy. */
public final class NpcChatPolicy {
    private NpcChatPolicy() {}
    public static final class Emotion {
        public int joy=50, trust=60, fear=10, fatigue=0, anger=0, sadness=0, curiosity=65;
        public void tick(boolean active) { fatigue=clamp(fatigue+(active?1:-3)); fear=clamp(fear-1); }
    }
    public record Decision(String reply, Call call, boolean hold, boolean resume) {
        public Decision(String reply, Call call) { this(reply,call,false,false); }
    }
    public enum Call { NONE, NORMAL, FORCED }
    public record Entry(long tick, String sender, String text) {}
    private static int clamp(int v) { return Math.max(0,Math.min(100,v)); }
    public static Decision decide(Emotion e,String value,String action,Map<String,Integer> items,Map<String,Integer> stored) {
        boolean forced=value.contains("プレイヤー命令");
        if(value.matches("(?s).*(再開|待機解除|もう行っていい|仕事に戻|採掘に戻).*")) return new Decision("待機を解除し、元の活動に戻ります。",Call.NONE,false,true);
        if(value.matches("(?s).*(留ま|とどま|待機|待って|そばにいて|近くにいて|動かないで).*")) return new Decision("近くに移動し、次の指示まで待機します。",forced?Call.FORCED:Call.NORMAL,true,false);
        if(forced||value.matches("(?s).*(来て|おいで|集合|こっち|こちらへ).*")) {
            if(!forced&&(e.fatigue>85||e.trust<25)) return new Decision("少し休んでからでもいいですか？",Call.NONE);
            return new Decision(forced?"プレイヤー命令を受領。直ちに向かいます。":"わかりました。そちらへ向かいます。",forced?Call.FORCED:Call.NORMAL);
        }
        if(value.matches("(?s).*(ありがとう|お疲れ|すごい).*")) {
            e.joy=clamp(e.joy+10);e.trust=clamp(e.trust+4);
            return new Decision("ありがとうございます。嬉しいです。",Call.NONE);
        }
        if(value.contains("ダイヤ")) return new Decision("ダイヤは所持"+items.getOrDefault("diamond",0)+"個、保管"+stored.getOrDefault("diamond",0)+"個です。",Call.NONE);
        return new Decision(value.matches("(?s).*(何して|状況|現在|今何).*")?"現在は"+action+"です。":"指示の意味を理解できませんでした。もう少し具体的に教えてください。",Call.NONE);
    }
    public static void remember(List<Entry> history,long tick,String sender,String text) {
        history.add(new Entry(tick,sender,text.substring(0,Math.min(240,text.length()))));
        while(history.size()>500)history.remove(0);
    }
}
