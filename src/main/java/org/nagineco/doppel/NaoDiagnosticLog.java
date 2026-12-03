package org.nagineco.doppel;

import com.google.gson.Gson;
import com.google.gson.GsonBuilder;
import net.minecraft.util.math.Vec3d;
import java.nio.file.*;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.*;
import java.util.logging.Logger;
import java.io.IOException;

/** Server-thread diagnostics, written as complete JSON arrays in atomic batches. */
final class NaoDiagnosticLog {
    private static final Logger LOG=Logger.getLogger("DNMS");
    private static final Gson JSON=new GsonBuilder().disableHtmlEscaping().create();
    private static final List<Map<String,Object>> pending=new ArrayList<>();
    private static Path directory;
    private static String session;
    private static long sequence, dropped;
    private NaoDiagnosticLog(){}
    static void open(Path gameDir){
        directory=gameDir.resolve("log").resolve("dnms");
        session=UUID.randomUUID().toString(); sequence=0; dropped=0; pending.clear();
        try { Files.createDirectories(directory); } catch(IOException e){LOG.warning("DNMS log directory: "+e);}
    }
    static void record(NaoLifeStore.Nao n,long time,int day,int tick,Vec3d pos,String event,String detail){
        if(directory==null)return;
        if(pending.size()>=8192){dropped++;return;}
        Map<String,Object> row=new LinkedHashMap<>();
        row.put("timestamp",Instant.now().toString());row.put("worldTick",time);
        row.put("day",day);row.put("loopTick",tick);row.put("npc",n.number);
        row.put("position",List.of(pos.x,pos.y,pos.z));row.put("event",event);row.put("detail",detail);
        row.put("goal",String.valueOf(n.goal));row.put("energy",n.energy);
        row.put("miningTier",n.miningTier);row.put("blockedSteps",n.blockedSteps);
        row.put("inventory",n.inventory==null?Map.of():new HashMap<>(n.inventory));
        pending.add(row);
    }
    static void flush(){
        if(directory==null||pending.isEmpty())return;
        Path tmp=directory.resolve(session+"-"+sequence+".tmp");
        Path dest=directory.resolve(session+"-"+sequence+".json");
        try{
            Files.createDirectories(directory);
            Files.writeString(tmp,JSON.toJson(Map.of("version",1,"session",session,"dropped",dropped,"events",pending)),StandardCharsets.UTF_8);
            try{Files.move(tmp,dest,StandardCopyOption.ATOMIC_MOVE);}
            catch(AtomicMoveNotSupportedException e){Files.move(tmp,dest,StandardCopyOption.REPLACE_EXISTING);}
            pending.clear();sequence++;dropped=0;
        }catch(IOException e){LOG.warning("DNMS diagnostic log write failed: "+e);}
    }
    static void close(){flush();directory=null;}
}
