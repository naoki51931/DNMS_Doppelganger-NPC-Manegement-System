package org.nagineco.doppel;

import net.minecraft.block.Blocks;
import net.minecraft.block.entity.ChestBlockEntity;
import net.minecraft.item.ItemStack;
import net.minecraft.registry.Registries;
import net.minecraft.server.world.ServerWorld;
import net.minecraft.util.Identifier;
import net.minecraft.util.math.BlockPos;
import net.minecraft.util.math.Vec3d;

/** Individual resource progression, executed on the server thread. */
public final class NaoMining {
    private NaoMining() {}
    private static final String WOOD="minecraft:oak_log", STONE="minecraft:cobblestone",
        RAW="minecraft:raw_iron", IRON="minecraft:iron_ingot", GEM="minecraft:diamond";
    private static int count(NaoLifeStore.Nao n,String k){return n.inventory.getOrDefault(k,0);}
    private static void take(NaoLifeStore.Nao n,String k,int c){n.inventory.compute(k,(a,b)->b==null||b<=c?null:b-c);}
    private static boolean spend(NaoLifeStore.Nao n,String k,int c){if(count(n,k)<c)return false;take(n,k,c);return true;}
    public static boolean step(ServerWorld w,Vec3d origin,NaoLifeStore.Nao n){
        if(n.energy<20||n.constructionActive)return false;
        if(prepare(n))return true;
        BlockPos center=BlockPos.ofFloored(origin);
        // Deposit only surplus; keep materials required for individual progression.
        for(int dx=-3;dx<=3;dx++)for(int dz=-3;dz<=3;dz++)for(int dy=-1;dy<=1;dy++){
            BlockPos p=center.add(dx,dy,dz);
            if(!w.isChunkLoaded(p)||Vec3d.ofCenter(p).squaredDistanceTo(origin)>16)continue;
            if(!(w.getBlockEntity(p) instanceof ChestBlockEntity chest))continue;
            for(String k:new String[]{GEM,IRON,STONE,WOOD}){
                int reserve=k.equals(WOOD)?6:k.equals(STONE)||k.equals(IRON)?3:0;
                if(count(n,k)<=reserve)continue;
                var item=Registries.ITEM.get(Identifier.of(k));
                for(int slot=0;slot<chest.size();slot++){
                    ItemStack stack=chest.getStack(slot);
                    if(stack.isEmpty()){chest.setStack(slot,new ItemStack(item));}
                    else if(stack.isOf(item)&&stack.getCount()<stack.getMaxCount()){stack.increment(1);}
                    else continue;
                    chest.markDirty();take(n,k,1);return done(n,"DEPOSIT "+k);
                }
            }
        }
        if(n.miningTier==0||count(n,WOOD)<2){
            boolean collected=NaoWorkPatch.harvest(w,origin,n);
            
            return collected;
        }
        String wanted=n.miningTier==1?STONE:n.miningTier==2?RAW:GEM;
        for(String target:new String[]{wanted,STONE})for(int dx=-3;dx<=3;dx++)for(int dz=-3;dz<=3;dz++)for(int dy=0;dy<=2;dy++){
            BlockPos p=center.add(dx,dy,dz);
            if(!w.isChunkLoaded(p)||Vec3d.ofCenter(p).squaredDistanceTo(origin)>16)continue;
            var state=w.getBlockState(p);
            String drop=state.isOf(Blocks.STONE)?STONE:
                state.isOf(Blocks.IRON_ORE)||state.isOf(Blocks.DEEPSLATE_IRON_ORE)?RAW:
                state.isOf(Blocks.DIAMOND_ORE)||state.isOf(Blocks.DEEPSLATE_DIAMOND_ORE)?GEM:null;
            if(drop==null||!drop.equals(target))continue;
            if(!w.isAir(p.north())&&!w.isAir(p.south())&&!w.isAir(p.east())&&!w.isAir(p.west())&&!w.isAir(p.up()))continue;
            if(n.inventory.values().stream().mapToInt(Integer::intValue).sum()>=64)return false;
            if(!w.setBlockState(p,Blocks.AIR.getDefaultState(),3))continue;
            n.inventory.merge(drop,1,Integer::sum);n.collection++;return done(n,"MINE "+drop);
        }
        return false;
    }
    static boolean prepare(NaoLifeStore.Nao n){
        if(n.energy<20||n.constructionActive)return false;
        if(n.inventory==null)n.inventory=new java.util.HashMap<>();
        if(n.miningTier==0&&spend(n,WOOD,3)){n.miningTier=1;return done(n,"CRAFT wooden pickaxe");}
        if(n.miningTier==1&&spend(n,STONE,3)){n.miningTier=2;return done(n,"CRAFT stone pickaxe");}
        if(n.miningTier>=2&&count(n,RAW)>0&&count(n,WOOD)>0){
            take(n,RAW,1);take(n,WOOD,1);n.inventory.merge(IRON,1,Integer::sum);return done(n,"SMELT iron");
        }
        if(n.miningTier==2&&spend(n,IRON,3)){n.miningTier=3;return done(n,"CRAFT iron pickaxe");}
        return false;
    }
    private static boolean done(NaoLifeStore.Nao n,String outcome){n.energy=Math.max(0,n.energy-2);n.lastAction="MINING";n.lastOutcome=outcome;return true;}
}
