pub fn position(x:i32,y:i32,anchor_height:i32,w:i32,h:i32,gap:i32,area:(i32,i32,i32,i32))->(i32,i32){
 let (ax,ay,aw,ah)=area;let left=x-w-gap;
 (left.clamp(ax,(ax+aw-w).max(ax)),(if left<ax {y-h-gap}else{y+(anchor_height-h)/2}).clamp(ay,(ay+ah-h).max(ay)))
}
#[cfg(test)]mod tests{use super::*;
 #[test]fn prefers_left_without_moving_anchor(){assert_eq!(position(1400,800,56,235,56,10,(0,0,1920,1040)),(1155,800));}
 #[test]fn near_left_edge_uses_space_above(){assert_eq!(position(15,800,56,235,56,10,(0,0,1920,1040)),(0,734));}
 #[test]fn supports_negative_monitor_coordinates(){assert_eq!(position(-400,900,56,235,56,10,(-1920,0,1920,1040)),(-645,900));}
}
