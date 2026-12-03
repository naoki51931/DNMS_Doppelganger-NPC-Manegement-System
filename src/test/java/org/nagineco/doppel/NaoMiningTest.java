package org.nagineco.doppel;
import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;

class NaoMiningTest {
    @Test void progressionAndIsolation() {
        var other=new NaoLifeStore.Nao();
        for(int i=0;i<256;i++){
            var n=new NaoLifeStore.Nao();
            assertFalse(NaoMining.prepare(n));
            n.inventory.put("minecraft:oak_log",6);
            assertTrue(NaoMining.prepare(n));
            assertEquals(1,n.miningTier);
            n.inventory.put("minecraft:cobblestone",3);
            assertTrue(NaoMining.prepare(n));
            assertEquals(2,n.miningTier);
            n.inventory.put("minecraft:raw_iron",3);
            for(int j=0;j<3;j++)assertTrue(NaoMining.prepare(n));
            assertEquals(3,n.inventory.get("minecraft:iron_ingot").intValue());
            assertFalse(n.inventory.containsKey("minecraft:raw_iron"));
            assertFalse(n.inventory.containsKey("minecraft:oak_log"));
            assertTrue(NaoMining.prepare(n));
            assertEquals(3,n.miningTier);
            assertFalse(n.inventory.containsKey("minecraft:iron_ingot"));
        }
        assertEquals(0,other.miningTier);
        assertTrue(other.inventory.isEmpty());
    }
    @Test void noFuelNoSmelting(){
        var n=new NaoLifeStore.Nao();
        n.miningTier=2;
        n.inventory.put("minecraft:raw_iron",1);
        assertFalse(NaoMining.prepare(n));
        assertEquals(1,n.inventory.get("minecraft:raw_iron").intValue());
    }
}
