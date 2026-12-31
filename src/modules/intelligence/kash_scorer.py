"""KASH scoring engine for comprehensive career intelligence assessment."""

from typing import Dict, List, Any, Optional, Tuple
from dataclasses import dataclass
from datetime import datetime
from enum import Enum

from src.core.logging import get_logger

logger = get_logger(__name__)


class ScoreComponent(str, Enum):
    """KASH scoring components.
    
    Aligned with the KASH framework:
    K = Knowledge (CV analysis, theoretical knowledge)
    A = Attitude (questionnaire: mindset, perseverance, stress management)
    S = Skills (practical challenges, domain-adaptive)
    H = Habits (filmed interview)
    """
    KNOWLEDGE = "knowledge"
    ATTITUDE = "attitude"
    SKILLS = "skills"
    HABITS = "habits"


def latest_attempts(assessments: List[Dict[str, Any]]) -> List[Dict[str, Any]]:
    """Keep the most recent attempt of each assessment, so a retake replaces the previous result."""
    latest: Dict[str, Dict[str, Any]] = {}
    for assessment in assessments:
        name = assessment['assessment_name']
        if name not in latest or assessment['created_at'] >= latest[name]['created_at']:
            latest[name] = assessment
    return list(latest.values())


def _clamp(value: Optional[float], maximum: float) -> float:
    return max(0.0, min(float(value or 0.0), maximum))


@dataclass
class KASHScore:
    """KASH domain score with metadata."""
    domain: ScoreComponent
    raw_score: float
    normalized_score: float
    confidence: float
    weight: float
    breakdown: Dict[str, float]
    evidence: List[str]
    last_updated: datetime


@dataclass
class CareerReadinessScore:
    """Career readiness assessment score."""
    overall_score: float
    knowledge_score: float
    attitude_score: float
    skills_score: float
    habits_score: float
    # Legacy fields kept in the API: abilities mirrors attitude, experience is no longer scored
    abilities_score: float = 0.0
    experience_score: float = 0.0
    confidence: float = 0.0
    strengths: List[str] = None
    improvement_areas: List[str] = None
    career_stage: str = ""
    recommendations: List[str] = None


class KASHScorer:
    """Advanced KASH scoring engine with weighted components and explainability."""
    
    def __init__(self):
        # KASH domain weights — aligned with KASH framework
        # K=Knowledge, A=Attitude, S=Skills, H=Habits
        self.default_weights = {
            ScoreComponent.KNOWLEDGE: 0.25,
            ScoreComponent.ATTITUDE: 0.25,
            ScoreComponent.SKILLS: 0.30,
            ScoreComponent.HABITS: 0.20,
        }
        
        # Career stage thresholds
        self.career_stages = {
            'explorer': (0, 40),
            'beginner': (40, 55),
            'intermediate': (55, 70),
            'advanced': (70, 85),
            'expert': (85, 100)
        }
        
        # Industry-specific weight adjustments
        self.industry_weights = {
            'technology': {
                ScoreComponent.SKILLS: 0.35,
                ScoreComponent.KNOWLEDGE: 0.25,
                ScoreComponent.ATTITUDE: 0.20,
                ScoreComponent.HABITS: 0.20,
            },
            'healthcare': {
                ScoreComponent.KNOWLEDGE: 0.35,
                ScoreComponent.ATTITUDE: 0.25,
                ScoreComponent.SKILLS: 0.20,
                ScoreComponent.HABITS: 0.20,
            },
            'business': {
                ScoreComponent.ATTITUDE: 0.30,
                ScoreComponent.HABITS: 0.25,
                ScoreComponent.KNOWLEDGE: 0.25,
                ScoreComponent.SKILLS: 0.20,
            },
            'education': {
                ScoreComponent.KNOWLEDGE: 0.30,
                ScoreComponent.ATTITUDE: 0.30,
                ScoreComponent.SKILLS: 0.20,
                ScoreComponent.HABITS: 0.20,
            },
            'electrical': {
                ScoreComponent.SKILLS: 0.35,
                ScoreComponent.KNOWLEDGE: 0.25,
                ScoreComponent.ATTITUDE: 0.20,
                ScoreComponent.HABITS: 0.20,
            },
            'mechanical': {
                ScoreComponent.SKILLS: 0.35,
                ScoreComponent.KNOWLEDGE: 0.25,
                ScoreComponent.ATTITUDE: 0.20,
                ScoreComponent.HABITS: 0.20,
            },
            'quality': {
                ScoreComponent.HABITS: 0.30,
                ScoreComponent.KNOWLEDGE: 0.25,
                ScoreComponent.SKILLS: 0.25,
                ScoreComponent.ATTITUDE: 0.20,
            },
            'logistics': {
                ScoreComponent.ATTITUDE: 0.30,
                ScoreComponent.SKILLS: 0.25,
                ScoreComponent.KNOWLEDGE: 0.25,
                ScoreComponent.HABITS: 0.20,
            },
        }
        
    
    def calculate_comprehensive_score(
        self,
        user_assessments: Dict[str, List[Dict[str, Any]]],
        industry: Optional[str] = None,
        career_goals: Optional[List[str]] = None,
        custom_weights: Optional[Dict[str, float]] = None
    ) -> CareerReadinessScore:
        """
        Calculate comprehensive KASH score from user assessments.
        
        Args:
            user_assessments: Dictionary of assessments by domain
            industry: Target industry for weight adjustment
            career_goals: List of career goals for scoring adjustment
            custom_weights: Optional custom weight overrides
            
        Returns:
            CareerReadinessScore with detailed breakdown
        """
        logger.info(f"Calculating comprehensive KASH score for user")
        
        try:
            # Get appropriate weights
            weights = self._get_weights(industry, custom_weights)
            
            # Calculate domain scores
            domain_scores = {}
            for component in ScoreComponent:
                assessments = user_assessments.get(component.value, [])
                domain_scores[component] = self._calculate_domain_score(
                    component, assessments, weights[component]
                )
            
            # Calculate overall score
            overall_score = sum(
                score.normalized_score * score.weight 
                for score in domain_scores.values()
            )
            
            # Calculate overall confidence
            overall_confidence = sum(
                score.confidence for score in domain_scores.values()
            ) / len(domain_scores)
            
            # Determine career stage
            career_stage = self._determine_career_stage(overall_score)
            
            # Generate insights and recommendations
            strengths, improvements = self._analyze_strengths_weaknesses(domain_scores)
            recommendations = self._generate_recommendations(
                domain_scores, career_stage, industry, career_goals
            )
            
            return CareerReadinessScore(
                overall_score=overall_score,
                knowledge_score=domain_scores[ScoreComponent.KNOWLEDGE].normalized_score,
                attitude_score=domain_scores[ScoreComponent.ATTITUDE].normalized_score,
                skills_score=domain_scores[ScoreComponent.SKILLS].normalized_score,
                habits_score=domain_scores[ScoreComponent.HABITS].normalized_score,
                abilities_score=domain_scores[ScoreComponent.ATTITUDE].normalized_score,
                confidence=overall_confidence,
                strengths=strengths,
                improvement_areas=improvements,
                career_stage=career_stage,
                recommendations=recommendations
            )
            
        except Exception as e:
            logger.error(f"KASH scoring failed: {e}")
            raise
    
    def _get_weights(
        self, 
        industry: Optional[str], 
        custom_weights: Optional[Dict[str, float]]
    ) -> Dict[ScoreComponent, float]:
        """Get scoring weights with industry and custom adjustments."""
        weights = self.default_weights.copy()
        
        # Apply industry-specific weights
        if industry and industry.lower() in self.industry_weights:
            industry_weights = self.industry_weights[industry.lower()]
            weights.update(industry_weights)
        
        # Apply custom weight overrides
        if custom_weights:
            for component_str, weight in custom_weights.items():
                try:
                    component = ScoreComponent('attitude' if component_str == 'abilities' else component_str)
                    weights[component] = weight
                except ValueError:
                    logger.warning(f"Invalid weight component: {component_str}")
        
        # Normalize weights to sum to 1.0
        total_weight = sum(weights.values())
        if total_weight <= 0:
            return self.default_weights.copy()
        if total_weight != 1.0:
            weights = {k: v / total_weight for k, v in weights.items()}
        
        return weights
    
    def _calculate_domain_score(
        self, 
        component: ScoreComponent, 
        assessments: List[Dict[str, Any]], 
        weight: float
    ) -> KASHScore:
        """Score a KASH module from the results its own assessments produced.
        
        Each module already grades itself from 0 to 100 and shows that score to the
        candidate, so the overall score builds on it instead of grading it a second time.
        """
        assessments = latest_attempts(assessments)
        if not assessments:
            return KASHScore(
                domain=component,
                raw_score=0.0,
                normalized_score=0.0,
                confidence=0.0,
                weight=weight,
                breakdown={},
                evidence=[f"No {component.value} assessments available"],
                last_updated=datetime.now()
            )
        
        scores = {a['assessment_name']: _clamp(a.get('normalized_score'), 100.0) for a in assessments}
        confidences = [_clamp(a.get('confidence_score'), 1.0) for a in assessments]
        module_score = sum(scores.values()) / len(scores)
        
        return KASHScore(
            domain=component,
            raw_score=module_score,
            normalized_score=module_score,
            confidence=sum(confidences) / len(confidences),
            weight=weight,
            breakdown=scores,
            evidence=[f"{name}: {score:.1f}/100" for name, score in scores.items()],
            last_updated=datetime.now()
        )
    
    def _determine_career_stage(self, overall_score: float) -> str:
        """Determine career stage based on overall score."""
        for stage, (min_score, max_score) in self.career_stages.items():
            if min_score <= overall_score < max_score:
                return stage
        return 'expert'
    
    def _analyze_strengths_weaknesses(
        self, 
        domain_scores: Dict[ScoreComponent, KASHScore]
    ) -> Tuple[List[str], List[str]]:
        """Analyze strengths and improvement areas."""
        strengths = []
        improvements = []
        
        # Sort domains by score
        sorted_domains = sorted(
            domain_scores.items(), 
            key=lambda x: x[1].normalized_score, 
            reverse=True
        )
        
        # Top 2 strengths
        for component, score in sorted_domains[:2]:
            if score.normalized_score >= 70:
                strengths.append(
                    f"Strong {component.value} performance ({score.normalized_score:.1f}/100)"
                )
        
        # Bottom 2 improvement areas
        for component, score in sorted_domains[-2:]:
            if score.normalized_score < 60:
                improvements.append(
                    f"Improve {component.value} domain ({score.normalized_score:.1f}/100)"
                )
        
        return strengths, improvements
    
    def _generate_recommendations(
        self,
        domain_scores: Dict[ScoreComponent, KASHScore],
        career_stage: str,
        industry: Optional[str],
        career_goals: Optional[List[str]]
    ) -> List[str]:
        """Generate personalized recommendations."""
        recommendations = []
        
        # Career stage recommendations
        stage_recommendations = {
            'explorer': [
                "Focus on building foundational knowledge across all domains",
                "Explore different career paths through assessments",
                "Develop basic technical and soft skills"
            ],
            'beginner': [
                "Deepen knowledge in chosen field",
                "Build practical skills through projects",
                "Develop problem-solving abilities"
            ],
            'intermediate': [
                "Specialize in advanced technical skills",
                "Develop leadership and collaboration abilities",
                "Build portfolio of complex projects"
            ],
            'advanced': [
                "Master advanced concepts and technologies",
                "Develop mentoring and leadership capabilities",
                "Contribute to industry innovations"
            ],
            'expert': [
                "Focus on thought leadership and innovation",
                "Mentor others and share knowledge",
                "Drive strategic initiatives"
            ]
        }
        
        recommendations.extend(stage_recommendations.get(career_stage, []))
        
        # Domain-specific recommendations
        for component, score in domain_scores.items():
            if score.normalized_score < 50:
                if component == ScoreComponent.KNOWLEDGE:
                    recommendations.append("Expand theoretical knowledge through courses and reading")
                elif component == ScoreComponent.ATTITUDE:
                    recommendations.append("Strengthen perseverance and stress management with small weekly goals")
                elif component == ScoreComponent.SKILLS:
                    recommendations.append("Build practical technical skills through hands-on projects")
                elif component == ScoreComponent.HABITS:
                    recommendations.append("Rehearse interviews regularly and support answers with concrete examples")
        
        # Industry-specific recommendations
        if industry:
            industry_recommendations = {
                'technology': [
                    "Stay updated with latest technologies and frameworks",
                    "Build strong portfolio on GitHub",
                    "Contribute to open-source projects"
                ],
                'healthcare': [
                    "Maintain current certifications and licenses",
                    "Develop patient care and communication skills",
                    "Stay updated with medical advancements"
                ],
                'business': [
                    "Develop analytical and strategic thinking",
                    "Build network of professional contacts",
                    "Gain experience in different business functions"
                ],
                'education': [
                    "Develop teaching and mentoring skills",
                    "Stay current with educational methodologies",
                    "Build subject matter expertise"
                ]
            }
            
            recommendations.extend(industry_recommendations.get(industry.lower(), []))
        
        return recommendations[:8]  # Top 8 recommendations
